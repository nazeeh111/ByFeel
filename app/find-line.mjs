import {lineFeatures,rankLines} from './line.mjs'
import {lineFit} from './line-fit.mjs'

export function proposeLines(rgba,w,h,marks){
  const features=lineFeatures(rgba,w,h,marks)
  const ranked=rankLines(features,lineFit)
  // Region scores are relative salience. They are not probabilities that a
  // proposal is correct. Never fill a field without affirmative selection.
  const offered=ranked[0]?.score>=.23?ranked.filter(p=>p.score>=.12):[]
  return {ranked,offered,edge:features?.edge??null}
}
