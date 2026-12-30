import {sheetDepth,sheetTarget} from './placement.mjs'

// Convert directly from the maker's uncertainty range. In particular,
// measuring a new sheet must not change an absolute starting margin.
// Preserve shared measurements until the final outward rounding.
export function rulerGuide(place,depth){
  if(!depth||!sheetTarget(place,depth))return null
  const to=sheetDepth(depth.tenths,depth.unit)
  const from=place.rule==='share'?to:sheetDepth(place.tenths,place.unit)
  if(!from||!to)return null
  // Physical distances times 10,000 in units of 0.005 mm.
  const [left,center,right]=place.rule==='end'?[
    to.low*10000-from.high*(10000-place.low),
    to.mark*10000-from.mark*(10000-place.mark),
    to.high*10000-from.low*(10000-place.high)
  ]:[from.low*place.low,from.mark*place.mark,from.high*place.high]
  if(left<=0||right>=to.low*10000||right-left>1800*to.low)return null
  const unit=depth.unit==='cm'?2000000:5080000
  return {low:Math.floor(left/unit),mark:Math.round(center/unit),high:Math.ceil(right/unit)}
}
