import {DatabaseSync} from 'node:sqlite'
import {readFileSync} from 'node:fs'
export function database(){
 const sql=new DatabaseSync(':memory:')
 sql.exec(readFileSync('drizzle/0000_rooms.sql','utf8'))
 return {prepare(query){
  const stmt=sql.prepare(query)
  return {bind(...args){return {first:()=>stmt.get(...args),run:()=>({meta:stmt.run(...args)})}}}
 }}
}
