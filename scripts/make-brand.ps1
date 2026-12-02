# Builds web logo + PWA icons from branding/*.png (faculty logos). Run: powershell -File scripts/make-brand.ps1
Add-Type -AssemblyName System.Drawing
$root = Split-Path $PSScriptRoot -Parent
$pub = Join-Path $root 'public'

function Save-Resized($srcPath, $dstPath, [int]$w, [int]$h, $bg, [double]$fill) {
  $src = [System.Drawing.Image]::FromFile($srcPath)
  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
  $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
  $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
  if ($bg) { $g.Clear($bg) } else { $g.Clear([System.Drawing.Color]::Transparent) }
  # fit the image inside (w*fill, h*fill), centred
  $scale = [Math]::Min($w * $fill / $src.Width, $h * $fill / $src.Height)
  $dw = $src.Width * $scale; $dh = $src.Height * $scale
  $g.DrawImage($src, ($w - $dw) / 2, ($h - $dh) / 2, $dw, $dh)
  $bmp.Save($dstPath, [System.Drawing.Imaging.ImageFormat]::Png)
  $g.Dispose(); $bmp.Dispose(); $src.Dispose()
}

$mark = Join-Path $root 'branding\logo-mark.png'
$banner = Join-Path $root 'branding\logo-banner.png'
$white = [System.Drawing.Color]::White

# banner keeps its aspect ratio (1843x680 -> 960x354)
Save-Resized $banner (Join-Path $pub 'logo-banner.png') 960 354 $null 1.0
Save-Resized $mark (Join-Path $pub 'logo-mark.png') 225 320 $null 1.0
# PWA icons: white background, logo inside the maskable safe zone (~60%)
Save-Resized $mark (Join-Path $pub 'icon-512.png') 512 512 $white 0.62
Save-Resized $mark (Join-Path $pub 'icon-192.png') 192 192 $white 0.62
Save-Resized $mark (Join-Path $pub 'favicon.png') 64 64 $null 0.95
Write-Host 'brand assets written'
