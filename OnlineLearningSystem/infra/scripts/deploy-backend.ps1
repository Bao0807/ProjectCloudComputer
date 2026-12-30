param(
    [string]$ApplicationName = "lms-backend",
    [string]$EnvironmentName = "lms-backend-dev",
    [string]$VersionLabel = "",
    [string]$ArtifactBucket = "",
    [string]$Region = "us-east-1",
    [switch]$SkipTests
)

$ErrorActionPreference = "Stop"

$BackendDir = Resolve-Path (Join-Path $PSScriptRoot "..\..\backend")
if (-not $VersionLabel) {
    $VersionLabel = "lms-backend-" + (Get-Date -Format "yyyyMMdd-HHmmss")
}

# Locate Maven (PATH first, then IntelliJ bundled Maven)
$mvnCmd = Get-Command mvn -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
if (-not $mvnCmd) {
    $bundled = Get-ChildItem -Path "C:\Program Files\JetBrains" -Filter "mvn.cmd" -Recurse -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($bundled) { $mvnCmd = $bundled.FullName }
}
if (-not $mvnCmd) {
    throw "Maven not found. Install Maven or configure IntelliJ IDEA bundled Maven."
}

Push-Location $BackendDir
try {
    Write-Host "1/4 Building lms-backend.jar using $mvnCmd ..." -ForegroundColor Cyan
    $mvnArgs = @("clean", "package")
    if ($SkipTests) { $mvnArgs += "-DskipTests" }
    & $mvnCmd @mvnArgs
    if ($LASTEXITCODE -ne 0) { throw "Maven build failed." }

    $jarPath = Join-Path $BackendDir "target\lms-backend.jar"
    if (-not (Test-Path $jarPath)) { throw "Expected artifact not found: $jarPath" }

    if (-not $ArtifactBucket) {
        $ArtifactBucket = (aws elasticbeanstalk create-storage-location --region $Region --query 'S3Bucket' --output text).Trim()
    }
    $s3Key = "$ApplicationName/$VersionLabel.jar"

    Write-Host "2/4 Uploading $jarPath to s3://$ArtifactBucket/$s3Key ..." -ForegroundColor Cyan
    aws s3 cp $jarPath "s3://$ArtifactBucket/$s3Key" --region $Region
    if ($LASTEXITCODE -ne 0) { throw "S3 upload failed." }

    Write-Host "3/4 Creating Elastic Beanstalk application version '$VersionLabel' ..." -ForegroundColor Cyan
    aws elasticbeanstalk create-application-version `
        --region $Region `
        --application-name $ApplicationName `
        --version-label $VersionLabel `
        --source-bundle "S3Bucket=$ArtifactBucket,S3Key=$s3Key" | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Failed to create EB application version." }

    Write-Host "4/4 Deploying '$VersionLabel' to '$EnvironmentName' ..." -ForegroundColor Cyan
    aws elasticbeanstalk update-environment `
        --region $Region `
        --application-name $ApplicationName `
        --environment-name $EnvironmentName `
        --version-label $VersionLabel | Out-Null
    if ($LASTEXITCODE -ne 0) { throw "Failed to update EB environment." }

    Write-Host "Deployment started. Waiting up to 5 minutes for Ready state..." -ForegroundColor Yellow
    aws elasticbeanstalk wait environment-updated `
        --region $Region `
        --application-name $ApplicationName `
        --environment-names $EnvironmentName

    $status = aws elasticbeanstalk describe-environments `
        --region $Region `
        --application-name $ApplicationName `
        --environment-names $EnvironmentName `
        --query 'Environments[0].{Status:Status,Health:Health,Version:VersionLabel,CNAME:CNAME}' `
        --output table
    Write-Host $status -ForegroundColor Green
} finally {
    Pop-Location
}
