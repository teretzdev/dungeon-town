Add-Type -AssemblyName UIAutomationClient
Add-Type -AssemblyName UIAutomationTypes
$p = Get-Process -Id 16828
$root = [System.Windows.Automation.AutomationElement]::FromHandle($p.MainWindowHandle)
$cond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Edit)
$edits = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $cond)
$out = New-Object System.Collections.Generic.List[string]
foreach ($e in $edits) {
  try {
    $v = $e.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).Current.Value
    if ($v -and $v.Trim()) { $out.Add($v) }
  } catch {}
}
$joined = ($out -join "`n")
$tcond = New-Object System.Windows.Automation.PropertyCondition([System.Windows.Automation.AutomationElement]::ControlTypeProperty, [System.Windows.Automation.ControlType]::Text)
$texts = $root.FindAll([System.Windows.Automation.TreeScope]::Descendants, $tcond)
foreach ($t in $texts) {
  try {
    $n = $t.Current.Name
    if ($n -and $n.Length -gt 60 -and -not $joined.Contains($n.Trim())) { $out.Add("TEXT: " + $n) }
  } catch {}
}
[System.IO.File]::WriteAllLines((Join-Path (Get-Location) 'scratch/uia-dump.txt'), $out, (New-Object System.Text.UTF8Encoding($false)))
Write-Output ("rows written: " + $out.Count)
