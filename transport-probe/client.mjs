import {createWebSocketStream} from '@agentclientprotocol/sdk/experimental/ws-client';
import {client,methods} from '@agentclientprotocol/sdk/unstable';
window.probe=async(token)=>{
  const report={ok:false,attempts:[]};
  try {
    const stream=await createWebSocketStream('ws://127.0.0.1:3284/acp?token='+token,{protocols:[]});
    const requests=[];
    const sendFrame=WebSocket.prototype.send;
    WebSocket.prototype.send=function(data){
      requests.push(typeof data==='string'?new Blob([data]).size:data.byteLength);
      return sendFrame.call(this,data);
    };
    const connection=client({name:'goose'}).connect(stream);
    await connection.agent.request(methods.agent.initialize,{protocolVersion:1,clientCapabilities:{},clientInfo:{name:'transport-check',version:'1'}});
    const uri='file:///sample.pdf';
    const prompt=async(size)=>{
      const before=requests.length;
      const resource={uri,mimeType:'application/pdf',blob:'QUJD'.repeat(size/3)};
      try{
        await connection.agent.request(methods.agent.session.prompt,{
          sessionId:'missing-13790',prompt:[{type:'resource',resource}]
        });
        throw Error('A missing session should not succeed');
      }catch(e){
        const result={size,bytes:requests.slice(before),code:e.code,detail:String(e.data??e.message).slice(0,120)};
        report.attempts.push(result);
        return result;
      }
    };
    const small=await prompt(3);
    const large=await prompt(30*1024*1024);
    const after=await prompt(3);
    report.ok=[small,large,after].every(r=>r.bytes.length===1 && r.code===-32002 && r.detail.includes('missing-13790')) && large.bytes[0]-small.bytes[0]===41943036;
  }catch(e){report.error=String(e.message).split('?')[0].slice(0,160)}
  return report;
};
