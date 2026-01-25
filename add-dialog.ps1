$filePath = "d:\Project\stock\stock-system\app\bills\page.tsx"
$content = Get-Content $filePath -Raw

# Find the position after BillView closing and before loans section
$pattern = '(\s+\}\)\s+)(\s+\{activeTab === "loans")'
$replacement = '$1`n      <ConfirmDialog`n        isOpen={deleteConfirm.isOpen}`n        title="Delete Bill"`n        message="Are you sure you want to delete this bill? This action cannot be undone."`n        confirmText="Delete"`n        cancelText="Cancel"`n        variant="danger"`n        onConfirm={confirmDelete}`n        onCancel={() => setDeleteConfirm({ isOpen: false, billId: null })}`n      />`n$2'

$newContent = $content -replace $pattern, $replacement
Set-Content $filePath -Value $newContent
Write-Host "ConfirmDialog added to bills page successfully"
