param(
    [Parameter(Mandatory = $true)]
    [string]$FrontendBucketName,

    [Parameter(Mandatory = $true)]
    [string]$ApiBaseUrl,

    [string]$VideoBucketUrl = "",
    [string]$Region = "us-east-1"
)

$ErrorActionPreference = "Stop"

# Guardrail: never allow deploying public web assets into a private video bucket
if ($FrontendBucketName -match "video") {
    throw "Refusing to deploy frontend assets to '$FrontendBucketName'. Use a dedicated static website bucket separate from the private video bucket."
}

$FrontendDir = Resolve-Path (Join-Path $PSScriptRoot "..\..\frontend")
Push-Location $FrontendDir

try {
    $env:VITE_API_BASE_URL = $ApiBaseUrl.TrimEnd('/')
    $env:VITE_S3_BUCKET_URL = $VideoBucketUrl.TrimEnd('/')
    $env:VITE_USE_MOCK = "false"

    Write-Host "1/4 Building React production bundle..." -ForegroundColor Cyan
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw "Vite build failed." }

    Write-Host "2/4 Ensuring S3 bucket '$FrontendBucketName' exists in '$Region'..." -ForegroundColor Cyan
    $bucketExists = $true
    aws s3api head-bucket --bucket $FrontendBucketName --region $Region 2>$null
    if ($LASTEXITCODE -ne 0) { $bucketExists = $false }

    if (-not $bucketExists) {
        if ($Region -eq "us-east-1") {
            aws s3api create-bucket --bucket $FrontendBucketName --region $Region | Out-Null
        } else {
            aws s3api create-bucket --bucket $FrontendBucketName --region $Region --create-bucket-configuration LocationConstraint=$Region | Out-Null
        }
    }

    Write-Host "3/4 Configuring S3 static website hosting (SPA fallback to index.html)..." -ForegroundColor Cyan
    aws s3api put-public-access-block --bucket $FrontendBucketName --region $Region `
        --public-access-block-configuration "BlockPublicAcls=true,IgnorePublicAcls=true,BlockPublicPolicy=false,RestrictPublicBuckets=false" | Out-Null

    aws s3 website "s3://$FrontendBucketName" --index-document index.html --error-document index.html --region $Region | Out-Null

    $policy = @{
        Version = "2012-10-17"
        Statement = @(
            @{
                Sid = "PublicReadStaticWebsite"
                Effect = "Allow"
                Principal = "*"
                Action = "s3:GetObject"
                Resource = "arn:aws:s3:::$FrontendBucketName/*"
            }
        )
    } | ConvertTo-Json -Depth 5 -Compress

    $tmpPolicy = Join-Path $env:TEMP "lms-fe-policy.json"
    [System.IO.File]::WriteAllText($tmpPolicy, $policy)
    try {
        aws s3api put-bucket-policy --bucket $FrontendBucketName --policy "file://$tmpPolicy" --region $Region | Out-Null
    } finally {
        Remove-Item -LiteralPath $tmpPolicy -Force -ErrorAction SilentlyContinue
    }

    Write-Host "4/4 Uploading dist/ assets to S3..." -ForegroundColor Cyan
    aws s3 sync dist "s3://$FrontendBucketName" --delete --region $Region `
        --exclude "index.html" --cache-control "public,max-age=31536000,immutable"
    aws s3 cp dist/index.html "s3://$FrontendBucketName/index.html" --region $Region `
        --content-type "text/html; charset=utf-8" --cache-control "no-cache"

    $websiteUrl = "http://$FrontendBucketName.s3-website-$Region.amazonaws.com"
    Write-Host ""
    Write-Host "Deployed successfully: $websiteUrl" -ForegroundColor Green
    Write-Host "Remember to add '$websiteUrl' to:" -ForegroundColor Yellow
    Write-Host "  1. Elastic Beanstalk env var: CORS_ALLOWED_ORIGINS"
    Write-Host "  2. S3 private video bucket CORS: AllowedOrigins"
} finally {
    Pop-Location
}
