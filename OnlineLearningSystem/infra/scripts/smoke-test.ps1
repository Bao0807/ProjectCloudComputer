param(
    [Parameter(Mandatory = $true)]
    [string]$ApiBaseUrl,

    [string]$VideoBucketUrl = "",
    [string]$FrontendUrl = ""
)

$ErrorActionPreference = "Continue"
$ApiBaseUrl = $ApiBaseUrl.TrimEnd('/')
$VideoBucketUrl = $VideoBucketUrl.TrimEnd('/')
$FrontendUrl = $FrontendUrl.TrimEnd('/')

$results = [System.Collections.Generic.List[object]]::new()

function Add-Check {
    param([string]$Name, [bool]$Passed, [string]$Detail)
    $status = if ($Passed) { "PASS" } else { "FAIL" }
    $color = if ($Passed) { "Green" } else { "Red" }
    Write-Host ("[{0}] {1} - {2}" -f $status, $Name, $Detail) -ForegroundColor $color
    $results.Add([pscustomobject]@{ Check = $Name; Status = $status; Detail = $Detail })
}

function Invoke-RawHttp {
    param(
        [string]$Method,
        [string]$Url,
        [hashtable]$Headers = @{}
    )
    try {
        $resp = Invoke-WebRequest -Method $Method -Uri $Url -Headers $Headers -UseBasicParsing -TimeoutSec 15 -ErrorAction Stop
        return [pscustomobject]@{ Code = [int]$resp.StatusCode; Headers = $resp.Headers; Body = $resp.Content }
    } catch {
        $webResp = $_.Exception.Response
        if ($null -ne $webResp) {
            $body = ""
            try {
                $stream = $webResp.GetResponseStream()
                if ($null -ne $stream) {
                    $reader = New-Object System.IO.StreamReader($stream)
                    $body = $reader.ReadToEnd()
                    $reader.Close()
                }
            } catch {}
            return [pscustomobject]@{ Code = [int]$webResp.StatusCode; Headers = $webResp.Headers; Body = $body }
        }
        return [pscustomobject]@{ Code = 0; Headers = @{}; Body = $_.Exception.Message }
    }
}

Write-Host "Running Mini LMS smoke tests against $ApiBaseUrl" -ForegroundColor Cyan

# 1. Root endpoint & security headers
$root = Invoke-RawHttp -Method "GET" -Url "$ApiBaseUrl/"
$requiredHeaders = @("X-Content-Type-Options", "X-Frame-Options", "Referrer-Policy", "Permissions-Policy")
$missingHeaders = @()
foreach ($h in $requiredHeaders) {
    $found = $false
    foreach ($k in $root.Headers.Keys) {
        if ($k -ieq $h) { $found = $true; break }
    }
    if (-not $found) { $missingHeaders += $h }
}
Add-Check -Name "Root GET /" -Passed ($root.Code -eq 200) -Detail "HTTP $($root.Code)"
Add-Check -Name "Security headers" -Passed ($missingHeaders.Count -eq 0) -Detail $(if ($missingHeaders.Count -eq 0) { "All 4 headers present" } else { "Missing: $($missingHeaders -join ', ')" })

# 2. Actuator health (UP and no internal components exposed)
$health = Invoke-RawHttp -Method "GET" -Url "$ApiBaseUrl/actuator/health"
$healthOk = ($health.Code -eq 200) -and ($health.Body -match '"status"\s*:\s*"UP"') -and ($health.Body -notmatch '"components"')
Add-Check -Name "Actuator /actuator/health" -Passed $healthOk -Detail "HTTP $($health.Code) | $($health.Body.Trim())"

# 3. Negative checks
$badId = Invoke-RawHttp -Method "GET" -Url "$ApiBaseUrl/api/v1/courses/abc"
Add-Check -Name "Bad course ID (expect 400)" -Passed ($badId.Code -eq 400) -Detail "HTTP $($badId.Code)"

$noAuthQuota = Invoke-RawHttp -Method "GET" -Url "$ApiBaseUrl/api/v1/videos/quota"
Add-Check -Name "Quota without token (expect 401)" -Passed ($noAuthQuota.Code -eq 401) -Detail "HTTP $($noAuthQuota.Code)"

# 4. Optional CORS preflight & frontend availability
if ($FrontendUrl) {
    $cors = Invoke-RawHttp -Method "OPTIONS" -Url "$ApiBaseUrl/api/v1/auth/login" -Headers @{
        "Origin" = $FrontendUrl
        "Access-Control-Request-Method" = "POST"
        "Access-Control-Request-Headers" = "content-type"
    }
    $allowOrigin = ""
    foreach ($k in $cors.Headers.Keys) {
        if ($k -ieq "Access-Control-Allow-Origin") { $allowOrigin = [string]$cors.Headers[$k]; break }
    }
    Add-Check -Name "CORS preflight for Frontend" -Passed ($cors.Code -eq 200 -and $allowOrigin -eq $FrontendUrl) -Detail "HTTP $($cors.Code) | Allow-Origin=$allowOrigin"

    $feHome = Invoke-RawHttp -Method "GET" -Url "$FrontendUrl/"
    Add-Check -Name "Frontend S3 / (expect 200)" -Passed ($feHome.Code -eq 200) -Detail "HTTP $($feHome.Code)"
}

# 5. Optional private video S3 bucket HTTP & HTTPS checks (must return 403)
if ($VideoBucketUrl) {
    $httpVideo = $VideoBucketUrl -replace '^https://', 'http://'
    $httpsVideo = $VideoBucketUrl -replace '^http://', 'https://'

    $vHttp = Invoke-RawHttp -Method "GET" -Url "$httpVideo/"
    Add-Check -Name "Video S3 HTTP blocked (expect 403)" -Passed ($vHttp.Code -eq 403) -Detail "HTTP $($vHttp.Code)"

    $vHttps = Invoke-RawHttp -Method "GET" -Url "$httpsVideo/"
    Add-Check -Name "Video S3 HTTPS blocked (expect 403)" -Passed ($vHttps.Code -eq 403) -Detail "HTTP $($vHttps.Code)"
}

$failed = @($results | Where-Object { $_.Status -eq "FAIL" })
Write-Host ""
Write-Host ("Summary: {0}/{1} passed" -f ($results.Count - $failed.Count), $results.Count) -ForegroundColor Cyan

if ($failed.Count -gt 0) {
    exit 1
}
exit 0
