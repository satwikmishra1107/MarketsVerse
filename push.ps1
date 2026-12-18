
$repo = "https://github.com/satwikmishra1107/MarketsVerse"

if (!(Test-Path ".git")) {
    Write-Host "Initializing Git repository..."
    git init
    git branch -M main
    git remote add origin $repo
}

# Push the current branch
$branch = git branch --show-current
Write-Host "You are on branch: $branch"

# main is live, so confirm first
if ($branch -eq "main") {
    $answer = Read-Host "Pushing main deploys the LIVE site. Continue? (y/n)"
    if ($answer -ne "y") {
        Write-Host "Stopped. Nothing was committed or pushed."
        exit
    }
}

git add .

$message = Read-Host "Enter commit message"

if ([string]::IsNullOrWhiteSpace($message)) {
    $message = "Updated MarketsVerse"
}

git commit -m "$message"

git push -u origin $branch
