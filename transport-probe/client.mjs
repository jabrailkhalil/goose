import {createWebSocketStream} from '@agentclientprotocol/sdk/experimental/ws-client';
window.probe=async(token)=>{
  const report={ok:false,attempts:[]};
  try {
    const stream=await createWebSocketStream('ws://127.0.0.1:3284/acp?token='+token,{protocols:[]});
    const writer=stream.writable.getWriter(), reader=stream.readable.getReader();
    async function send(id,method,params){
      const request={jsonrpc:'2.0',id,method,params};
      const entry={id,method,bytes:new TextEncoder().encode(JSON.stringify(request)).length};
      report.attempts.push(entry);
      await writer.write(request);
      while(true){
        const {value,done}=await reader.read();
        if(done)throw Error('Closed');
        if(value.id!==id)continue;
        entry.reply=value.error?.code ?? 'ok';
        entry.detail=JSON.stringify(value.error || {}).slice(0,200);
        return entry;
      }
    }
    const init=await send(1,'initialize',{protocolVersion:1,clientCapabilities:{},clientInfo:{name:'transport-check',version:'1'}});
    if(init.reply!=='ok')return report;
    const prompt=(id,size)=>send(id,'session/prompt',{sessionId:'missing-13790',prompt:[{type:'resource',resource:{uri:'file:///sample.pdf',mimeType:'application/pdf',blob:'QUJD'.repeat(size/3)}}]});
    const small=await prompt(2,3);
    const large=await prompt(3,30*1024*1024);
    const after=await prompt(4,3);
    report.ok=small.reply===large.reply && after.reply===small.reply && small.detail===large.detail && /session|thread/i.test(small.detail) && large.bytes>41943040;
  }catch(e){report.error=String(e.message).split('?')[0].slice(0,160)}
  return report;
};
