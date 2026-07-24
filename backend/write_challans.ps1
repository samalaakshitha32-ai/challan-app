$b64 = Get-Content -Path "challans.b64" -Raw
$bytes = [System.Convert]::FromBase64String($b64.Trim())
[System.IO.File]::WriteAllBytes("src\routes\challans.ts", $bytes)
Write-Host "challans.ts updated successfully."
