param([Parameter(Mandatory=$true)][string]$Root)
$ErrorActionPreference='Stop'
$conn=$null
$copy=Join-Path $Root ('data/_travail_excel_'+[guid]::NewGuid().ToString('N')+'.mdb')
function Rows($sql){
 $cmd=$conn.CreateCommand();$cmd.CommandText=[regex]::Replace($sql,' AS (\w+)',' AS [$1]')
 $r=$cmd.ExecuteReader();$list=New-Object 'System.Collections.Generic.List[object]'
 try {while($r.Read()){$o=[ordered]@{};for($i=0;$i -lt $r.FieldCount;$i++){$v=$r.GetValue($i);if($v -is [DBNull]){$v=$null}elseif($v -is [datetime]){$v=$v.ToString('s')}elseif($v -is [string]){$v=$v.Trim()};$o[$r.GetName($i)]=$v};$list.Add([pscustomobject]$o)}}finally{$r.Dispose();$cmd.Dispose()}
 return $list.ToArray()
}
try {
 $source=(Get-Content (Join-Path $Root 'scripts/source.txt') -Raw).Trim()
 $before=Get-Item -LiteralPath $source;$len=$before.Length;$ticks=$before.LastWriteTimeUtc.Ticks;$at=Get-Date
 Copy-Item -LiteralPath $source -Destination $copy
 $after=Get-Item -LiteralPath $source
 if($after.Length -ne $len -or $after.LastWriteTimeUtc.Ticks -ne $ticks){throw 'Base modifiee pendant la copie. Relancer.'}
 $conn=New-Object System.Data.OleDb.OleDbConnection ('Provider=Microsoft.ACE.OLEDB.12.0;Data Source='+$copy+';Mode=Read;OLE DB Services=-2;Persist Security Info=False;');$conn.Open()
 $d=[ordered]@{
 capturedAt=$at.ToString('s');source=$after.Name
 groups=@(Rows 'SELECT [OrgClasGrp-Grp] AS id,[Clas-Grp] AS classId,[DatDéb-Grp] AS startsAt,[DatFin-Grp] AS endsAt FROM [T Groupes]')
 classes=@(Rows 'SELECT [No-Cl] AS id,[Lib-Cl] AS label FROM [T Classes]')
 sections=@(Rows 'SELECT [No-Sect] AS id,[Intit-Sect] AS label FROM [T Sections]')
 units=@(Rows 'SELECT [Clas-Un] AS classId,[Section-Un] AS sectionId,[ECTS-Un] AS ects FROM [T Unités]')
 courses=@(Rows 'SELECT [Id-OCGC] AS id,[OrgClasGrp-OCGC] AS groupId,[Cours-OCGC] AS courseId,[NbPér-OCGC] AS periods,[PartAuto-OCGC] AS autonomy,[PartSupp-OCGC] AS additional,[IDHR] AS scheduleId FROM [T OrgClasGrp Cours]')
 labels=@(Rows 'SELECT [No-Cours] AS id,[Lib-Cours] AS label FROM [T Cours]')
 teachers=@(Rows 'SELECT [Id_Prof] AS id,[NomProf] AS lastName,[PréProf] AS firstName FROM [T Professeurs]')
 assignments=@(Rows 'SELECT [Id_Prof] AS teacherId,[Id_OCGC] AS courseId FROM [T Attributions]')
 schedules=@(Rows 'SELECT [Id-Hor] AS id,[DatDéb-Hor] AS startsAt,[DatFin-Hor] AS endsAt FROM [T Horaire]')
 slots=@(Rows 'SELECT [Horaire] AS scheduleId,[Jour] AS day,[Sem_Début] AS firstWeek,[Sem_Fin] AS lastWeek,[Heure_Début] AS startTime,[Heure_Fin] AS endTime,[Périodicité] AS frequency FROM [T HoraireDétail]')
 }
 $out=Join-Path $Root 'data/excel_ue.json'
 [IO.File]::WriteAllText($out,($d|ConvertTo-Json -Depth 8),[Text.UTF8Encoding]::new($false))
 Write-Output ('Groupes: '+$d.groups.Count+'; cours: '+$d.courses.Count+'; horaires: '+$d.schedules.Count+'; plages: '+$d.slots.Count)
}finally{
 if($conn){$conn.Close();$conn.Dispose()};[System.Data.OleDb.OleDbConnection]::ReleaseObjectPool();[GC]::Collect();[GC]::WaitForPendingFinalizers()
 if(Test-Path -LiteralPath $copy){Remove-Item -LiteralPath $copy -Force}
}
