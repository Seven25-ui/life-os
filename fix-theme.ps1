$files = Get-ChildItem -Path "app", "components" -Recurse -Include *.tsx

foreach ($file in $files) {
    $content = Get-Content $file.FullName -Raw
    $original = $content

    # Backgrounds
    $content = $content -replace 'bg-\[#0f0f17\]', 'bg-gray-100 dark:bg-[#0f0f17]'
    $content = $content -replace 'bg-\[#14141f\]', 'bg-white dark:bg-[#14141f]'
    $content = $content -replace 'bg-\[#1a1a25\]', 'bg-white dark:bg-[#1a1a25]'

    # Borders
    $content = $content -replace 'border-gray-800', 'border-gray-200 dark:border-gray-800'
    $content = $content -replace 'border-gray-700', 'border-gray-300 dark:border-gray-700'

    # Text colors
    $content = $content -replace 'text-white(?!\s)', 'text-gray-900 dark:text-white'
    $content = $content -replace 'text-gray-300', 'text-gray-700 dark:text-gray-300'
    $content = $content -replace 'text-gray-400', 'text-gray-600 dark:text-gray-400'

    # Hover backgrounds
    $content = $content -replace 'hover:bg-gray-800/50', 'hover:bg-gray-200 dark:hover:bg-gray-800/50'
    $content = $content -replace 'hover:bg-gray-800', 'hover:bg-gray-200 dark:hover:bg-gray-800'
    $content = $content -replace 'bg-gray-800', 'bg-gray-200 dark:bg-gray-800'

    if ($content -ne $original) {
        Set-Content -Path $file.FullName -Value $content -NoNewline
        Write-Host "Updated: $($file.FullName)" -ForegroundColor Green
    }
}

Write-Host "Theme fix complete!" -ForegroundColor Cyan