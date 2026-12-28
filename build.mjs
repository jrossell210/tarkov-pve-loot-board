import fs from 'node:fs';
import {stripTypeScriptTypes} from 'node:module';
for(const file of ['market','app']){
  if(fs.existsSync(file+'.ts')) fs.writeFileSync(file+'.js',stripTypeScriptTypes(fs.readFileSync(file+'.ts','utf8')));
}
