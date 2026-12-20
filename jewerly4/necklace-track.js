// Hand-tracked every 12 frames at 24 fps. Coordinates on a 360 x 202.5 plane:
// pendant center, left and right neck contours, and projected world unit.
function necklaceAt(seconds) {
  const keys = [
    [176,151,142.5,103,217.3,108,25],
    [178,152,144.6,104,220.4,109,25],
    [181,152,147.6,106,223.8,109,25],
    [184,152,149.2,107,225.1,109,25],
    [187,152,149.6,109,224.7,109,25],
    [186,153,147.8,111,223,109,25],
    [184,155,145.8,114,219.1,109,25],
    [182,157,145.7,117,217.5,110,25],
    [182,159,146.3,118,217,111,25],
    [183,160,146.8,118,218.6,114,25],
    [184,160,148.6,118,221.2,116,25],
    [186,160,149.5,118,226,118,25],
    [187,160,153.1,118,230,119,25],
    [190,160,154.7,119,233.3,119,25],
    [191,160,156.8,119,234.1,118,25],
    [190,159,154.8,119,232.8,117,25],
    [188,159,152.5,119,231.3,117,25]
  ]
  const f=Math.min(16,Math.max(0,seconds*2)),i=Math.floor(f),s=f-i
  const key=n=>keys[Math.min(16,Math.max(0,n))]
  // Cubic interpolation keeps the setting moving smoothly between landmarks.
  const [x,y,lx,ly,rx,ry,unit]=keys[i].map((b,j)=>{
    const a=key(i-1)[j],c=key(i+1)[j],d=key(i+2)[j]
    return b+.5*s*(c-a+s*(2*a-5*b+4*c-d+s*(3*(b-c)+d-a)))
  })
  return {x,y,lx,ly,rx,ry,unit}
}
