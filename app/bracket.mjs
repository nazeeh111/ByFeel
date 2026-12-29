// A bounded recognition interview on one continuous change. No video is
// sent anywhere. The initial frame is a yes only after the maker confirms it.
export function bracket(start,end,replies=[]){
  if(!Number.isFinite(start)||!Number.isFinite(end)||start<0||end-start<.1||
      !Array.isArray(replies)||replies.length>5)throw Error('Choose a later frame so there is something to compare.')
  let first=null,last=end
  for(const [i,answer] of replies.entries()){
    if(![true,false,null].includes(answer))throw Error('Answer the comparison first.')
    if(answer===null)return {state:'unknown'}
    if(i===0&&answer===false)return {state:'move'}
    if(i===1){
      if(answer)return {state:'earlier'}
      first=start
    }else if(i>1){
      if(answer)last=(first+last)/2
      else first=(first+last)/2
    }
  }
  if(first!==null&&(last-first<=.22||replies.length===5))return {state:'complete',early:first,ready:last}
  return {state:'ask',at:replies.length===0?end:replies.length===1?start:(first+last)/2}
}
