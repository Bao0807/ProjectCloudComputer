param(
    [Parameter(Mandatory = $true)]
    [ValidateSet("start", "stop", "status")]
    [string]$Action,

    [string]$DBInstanceIdentifier = "lms-db-dev",
    [string]$EnvironmentName = "lms-backend-dev",
    [switch]$IncludeEbAsg,
    [string]$Region = "us-east-1"
)

$ErrorActionPreference = "Stop"

function Get-EbAsgName {
    $envId = (aws elasticbeanstalk describe-environments `
        --region $Region `
        --environment-names $EnvironmentName `
        --query 'Environments[0].EnvironmentId' `
        --output text).Trim()
    if (-not $envId -or $envId -eq "None") {
        throw "Could not resolve EnvironmentId for '$EnvironmentName'."
    }
    $asgName = (aws autoscaling describe-auto-scaling-groups `
        --region $Region `
        --query "AutoScalingGroups[?contains(AutoScalingGroupName, 'awseb-$envId')].AutoScalingGroupName" `
        --output text).Trim()
    return $asgName
}

if ($Action -eq "status") {
    Write-Host "=== RDS ($DBInstanceIdentifier) ===" -ForegroundColor Cyan
    aws rds describe-db-instances --region $Region --db-instance-identifier $DBInstanceIdentifier `
        --query 'DBInstances[0].{DB:DBInstanceIdentifier,Status:DBInstanceStatus,Class:DBInstanceClass}' --output table

    $asg = Get-EbAsgName
    if ($asg) {
        Write-Host "=== EB Auto Scaling Group ($asg) ===" -ForegroundColor Cyan
        aws autoscaling describe-auto-scaling-groups --region $Region --auto-scaling-group-names $asg `
            --query 'AutoScalingGroups[0].{Min:MinSize,Max:MaxSize,Desired:DesiredCapacity}' --output table
    }
    exit 0
}

if ($Action -eq "stop") {
    Write-Host "Stopping RDS '$DBInstanceIdentifier' (AWS auto-restarts after 7 days)..." -ForegroundColor Cyan
    aws rds stop-db-instance --region $Region --db-instance-identifier $DBInstanceIdentifier | Out-Null

    if ($IncludeEbAsg) {
        $asg = Get-EbAsgName
        Write-Host "Scaling EB Auto Scaling Group '$asg' down to 0/0/0 (terminates EC2, preserves EB config/EIP)..." -ForegroundColor Cyan
        aws autoscaling update-auto-scaling-group --region $Region --auto-scaling-group-name $asg `
            --min-size 0 --max-size 0 --desired-capacity 0
    }
    Write-Host "Done." -ForegroundColor Green
    exit 0
}

if ($Action -eq "start") {
    Write-Host "Starting RDS '$DBInstanceIdentifier'..." -ForegroundColor Cyan
    aws rds start-db-instance --region $Region --db-instance-identifier $DBInstanceIdentifier | Out-Null
    Write-Host "Waiting for RDS to become available (~2-3 min)..." -ForegroundColor Yellow
    aws rds wait db-instance-available --region $Region --db-instance-identifier $DBInstanceIdentifier

    if ($IncludeEbAsg) {
        $asg = Get-EbAsgName
        Write-Host "Scaling EB Auto Scaling Group '$asg' up to 1/1/1..." -ForegroundColor Cyan
        aws autoscaling update-auto-scaling-group --region $Region --auto-scaling-group-name $asg `
            --min-size 1 --max-size 1 --desired-capacity 1
        Write-Host "Wait ~3 minutes for Elastic Beanstalk EC2 bootstrap and Spring Boot startup." -ForegroundColor Yellow
    }
    Write-Host "Done." -ForegroundColor Green
    exit 0
}
