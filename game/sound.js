// 음원 파일 없이 WebAudio로 만드는 효과음과 배경음악
const Sound=(()=>{let c,m,bg,muted=false,next=0,step=0,timer;
const AC=window.AudioContext||window.webkitAudioContext,now=()=>c?c.currentTime:0;
const on=()=>{if(!AC)return;if(!c){try{c=new AC()}catch{return}m=c.createGain();m.gain.value=muted?0:.5;m.connect(c.destination);bg=c.createGain();bg.gain.value=.34;bg.connect(m)}c.resume()};
const tone=(f,d,{type='triangle',g=.3,to,at=0,out}={})=>{if(!c)return;const t=(at||c.currentTime),o=c.createOscillator(),v=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);v.gain.setValueAtTime(g,t);v.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(v).connect(out||m);o.start(t);o.stop(t+d+.02)};
const noise=(d,g=.3,f=900)=>{if(!c)return;const n=c.sampleRate*d,b=c.createBuffer(1,n,c.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n);const s=c.createBufferSource(),q=c.createBiquadFilter(),v=c.createGain();s.buffer=b;q.type='lowpass';q.frequency.value=f;v.gain.value=g;s.connect(q).connect(v).connect(m);s.start()};
const N=n=>440*2**((n-69)/12),lead=[76,0,79,81,79,0,76,72, 74,0,76,79,76,0,74,0, 72,0,76,79,81,0,84,81, 79,76,74,76,72,0,0,0],bass=[48,48,45,45,41,41,43,43];
const loop=()=>{while(next<c.currentTime+.25){const s=step%32,l=lead[s];if(l)tone(N(l),.2,{type:'square',g:.12,at:next,out:bg});if(s%2===0)tone(N(bass[(step>>2)%8])*(s%4?2:1),.22,{g:.42,at:next,out:bg});if(s%4===2)tone(6000,.03,{type:'square',g:.03,at:next,out:bg});next+=.15;step++}};
return{on,play(){on();clearInterval(timer);if(!c)return;next=c.currentTime+.1;step=0;timer=setInterval(loop,80)},stop(){clearInterval(timer)},
mute(v){muted=v;if(m)m.gain.value=v?0:.5},pause(v){if(c)v?c.suspend():c.resume()},
shot:()=>tone(720,.06,{g:.07,to:1100}),hit:()=>tone(300,.06,{g:.12,to:200,type:'square'}),
kill:n=>{tone(420+n*28,.12,{g:.26,to:840+n*40});noise(.08,.16,2400)},item:()=>{tone(880,.09,{g:.24});tone(1320,.16,{g:.24,at:now()+.07})},
power:()=>[523,659,784,1047].forEach((f,i)=>tone(f,.28,{g:.28,at:now()+i*.08,type:'square'})),hurt:()=>{tone(260,.3,{g:.4,to:70,type:'sawtooth'});noise(.2,.3,700)},
boss:()=>[196,185,196,185].forEach((f,i)=>tone(f,.2,{g:.3,at:now()+i*.2,type:'sawtooth'})),end:()=>[784,659,523,659,1047].forEach((f,i)=>tone(f,.26,{g:.3,at:now()+i*.14}))}})();
