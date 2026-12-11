param([Parameter(Mandatory=$true)][string]$Root)
$ErrorActionPreference='Stop'
$file=Get-ChildItem -LiteralPath (Join-Path $Root 'exports') -Filter 'UE_IFC_*.xlsx' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
$excel=$null;$book=$null
try {
 $excel=New-Object -ComObject Excel.Application
 $excel.Visible=$false;$excel.DisplayAlerts=$false
 $book=$excel.Workbooks.Open($file.FullName)
 $excel.CalculateFullRebuild()
 $book.Save()
 Write-Output ('Recalcul Excel termine : '+$file.Name)
}finally{
 if($book){$book.Close($false);[void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($book)}
 if($excel){$excel.Quit();[void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($excel)}
 [GC]::Collect();[GC]::WaitForPendingFinalizers()
}
