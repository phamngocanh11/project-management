# Install shadcn/ui dependencies
Write-Host "Installing shadcn/ui dependencies..." -ForegroundColor Cyan

npm install tailwind-merge@^2.5.4 --save
npm install clsx@^2.1.1 --save
npm install class-variance-authority@^0.7.0 --save
npm install @radix-ui/react-dialog@^1.1.2 --save
npm install @radix-ui/react-select@^2.1.2 --save
npm install @radix-ui/react-tabs@^1.1.1 --save
npm install @radix-ui/react-slot@^1.1.0 --save
npm install @radix-ui/react-label@^2.1.0 --save

Write-Host "`nChecking installation..." -ForegroundColor Cyan

if (Test-Path "node_modules\tailwind-merge") {
    Write-Host "✓ tailwind-merge installed" -ForegroundColor Green
} else {
    Write-Host "✗ tailwind-merge NOT found" -ForegroundColor Red
}

if (Test-Path "node_modules\@radix-ui\react-dialog") {
    Write-Host "✓ @radix-ui/react-dialog installed" -ForegroundColor Green
} else {
    Write-Host "✗ @radix-ui/react-dialog NOT found" -ForegroundColor Red
}

Write-Host "`nDone! Please restart your dev server." -ForegroundColor Yellow

