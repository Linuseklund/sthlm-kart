// © OpenStreetMap contributors, ODbL. Local metric coordinates quantised to 20 cm.
import sture from './geo/city0.json' with {type:'json'}
import gamla from './geo/city1.json' with {type:'json'}
import soder from './geo/city2.json' with {type:'json'}
import strand from './geo/city3.json' with {type:'json'}
import oden from './geo/city4.json' with {type:'json'}
import bro from './geo/city5.json' with {type:'json'}
export const cityData=[sture,gamla,soder,strand,oden,bro]
export function points(row){
 const p=[]
 for(let i=0;i<row.length;i+=2)p.push([row[i]/5,row[i+1]/5])
 return p
}
