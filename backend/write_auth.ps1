$b64 = Get-Content -Path "auth.b64" -Raw
$bytes = [System.Convert]::FromBase64String($b64.Trim())
[System.IO.File]::WriteAllBytes("src\routes\auth.ts", $bytes)
Write-Host "auth.ts updated successfully."
