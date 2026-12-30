import test from 'node:test';
import assert from 'node:assert/strict';
import {SETTINGS_KEY,collectFields,restoreFields,restoreValue,loadSaved,saveSaved,forgetSaved,validSavedCities} from './form-memory.mjs';
function control({id='',type='text',value='',checked=false,dataset={},group=null,options=[]}={}){
 return {id,type,value,checked,dataset,tagName:options.length?'SELECT':'INPUT',options:options.map(value=>({value})),closest:()=>group};
}
test('save and restore text, empty values, false checkboxes, modes and airport IDs',()=>{
 const fields=[control({id:'call',value:'G0MMM'}),control({id:'dmr',value:''}),control({id:'uk',type:'checkbox',checked:false}),control({type:'checkbox',checked:true,dataset:{mode:'DMR'}}),control({type:'checkbox',checked:true,value:'EGCN',group:{id:'airport-uk-choices'}}),control({id:'file',type:'file',value:'private'}),control({id:'secret',type:'password',value:'secret'}),control({id:'format',type:'select-one',value:'cap',options:['rf','cap']})];
 const form={querySelectorAll:()=>fields};const snapshot=collectFields(form);
 assert.deepEqual(snapshot,{'id:call':'G0MMM','id:dmr':'','id:uk':false,'mode:DMR':true,'airport-uk-choices:EGCN':true,'id:format':'cap'});
 for(const x of fields){x.value=x.id==='format'?'rf':x.id==='file'?'new file':x.id==='secret'?'new secret':'changed';x.checked=false;}
 fields[2].checked=true;fields[4].value='EGCN';
 restoreFields(form,snapshot);
 assert.equal(fields[0].value,'G0MMM');assert.equal(fields[1].value,'');assert.equal(fields[2].checked,false);assert.equal(fields[3].checked,true);assert.equal(fields[4].checked,true);assert.equal(fields[5].value,'new file');assert.equal(fields[6].value,'new secret');assert.equal(fields[7].value,'cap');
 restoreFields(form,{'id:format':'capplus'});assert.equal(fields[7].value,'cap');restoreValue(fields[7],'missing');assert.equal(fields[7].value,'cap');
});
test('storage version, corrupt data, blocked storage and removal',()=>{
 const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)};
 const payload={fields:{'id:call':'G0MMM'},hotspots:{digital:{DMR:{enabled:true,fields:{freq:'434.000'},groups:[{tg:'260',name:'Poland'}]}}},cities:{uk:[['Doncaster',53.52,-1.12]]}};
 assert.equal(saveSaved(s,payload),true);assert.deepEqual(loadSaved(s),{...payload,version:1});assert.equal(forgetSaved(s),true);assert.equal(loadSaved(s),null);
 m.set(SETTINGS_KEY,'bad json');assert.equal(loadSaved(s),null);m.set(SETTINGS_KEY,'{"version":2,"fields":{}}');assert.equal(loadSaved(s),null);
 assert.equal(saveSaved(null,payload),false);assert.equal(loadSaved(null),null);assert.equal(forgetSaved(null),false);
});
test('stored broadcast city positions validated by country',()=>{
 assert.deepEqual(validSavedCities([['Doncaster',53.52,-1.12],['Warszawa',52.23,21.01],['Invalid',NaN,0]],'uk'),[['Doncaster',53.52,-1.12]]);
 assert.deepEqual(validSavedCities([['Warszawa',52.23,21.01],['Doncaster',53.52,-1.12]],'pl'),[['Warszawa',52.23,21.01]]);
});
