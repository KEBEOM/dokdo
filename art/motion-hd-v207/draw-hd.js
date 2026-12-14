// x, y are camera-relative foot coordinates in 32-unit tile space.
// Set backingScale to the number of canvas pixels per world unit.
// Use the 3-column sheets and a full-resolution canvas.
function drawDokdoHD(ctx, image, x, y, direction, moving, elapsedMs, backingScale=4) {
  const row = ['down','left','right','up'].indexOf(direction)
  if (row < 0 || image.width !== 576 || image.height !== 768) throw Error('Check direction and sheets/ PNG')
  const col = moving ? [1,0,2,0][Math.floor(elapsedMs/140)%4] : 0
  const size = Math.round(48*backingScale)
  ctx.save()
  ctx.setTransform(1,0,0,1,0,0)
  ctx.imageSmoothingEnabled=false
  ctx.drawImage(image,192*col,192*row,192,192,Math.round((x-24)*backingScale),Math.round((y-46)*backingScale),size,size)
  ctx.restore()
}
if(typeof module!=='undefined') module.exports=drawDokdoHD
