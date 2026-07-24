$b64 = Get-Content -Path "challans_page.b64" -Raw
$bytes = [System.Convert]::FromBase64String($b64.Trim())
[System.IO.File]::WriteAllBytes("src\pages\Challans.tsx", $bytes)
Write-Host "Challans.tsx updated successfully."
