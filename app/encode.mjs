import './vendor/jpeg-encoder.js'
import {frame} from './book.mjs'

// Encode just the selected canvas. Some WebViews can read pixels but return
// "data:," for JPEG or add an EXIF block. Re-encode those pixels locally.
// If the browser refuses access to pixels, propagate the refusal.
export function picture(canvas,quality) {
  const native=canvas.toDataURL('image/jpeg',quality)
  try{return frame(native)}catch{}
  const pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height)
  const encoder=typeof packagedJPEG==='function'?packagedJPEG:window['jpeg-js']?.encode
  if(!encoder)throw Error('The browser could not save this picture.')
  const bytes=encoder({width:canvas.width,height:canvas.height,data:pixels.data},Math.round(quality*100)).data
  let binary=''
  for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192))
  return frame('data:image/jpeg;base64,'+btoa(binary))
}
