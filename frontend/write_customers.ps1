$b64 = Get-Content -Path "customers.b64" -Raw
$bytes = [System.Convert]::FromBase64String($b64.Trim())
[System.IO.File]::WriteAllBytes("src\pages\Customers.tsx", $bytes)
Write-Host "Customers.tsx updated successfully."
