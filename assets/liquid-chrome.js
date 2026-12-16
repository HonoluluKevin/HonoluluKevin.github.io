/* Liquid chrome bar: a WebGL port of render_chrome.py. Usage: liquidChrome(canvasEl) -> stop() */
function liquidChrome(canvas, opts) {
  opts = opts || {};
  var speed = opts.speed != null ? opts.speed : 1.0, fps = opts.fps || 30;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return function () {};
  var gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false });
  if (!gl) return function () {};
  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.0,1.0);}';
  var FS = 'precision highp float;\nfloat tanh_(float x){float e=exp(2.0*clamp(x,-10.0,10.0));return (e-1.0)/(e+1.0);}\nuniform vec2 uRes;\nuniform float uTime;\nfloat fwu(float u,float v,float t){return 1.000000*sin(0.336901*u+-0.695134*v+1.487924+0.3087*t)+0.600000*sin(0.680418*u+0.849356*v+3.657832+-0.2770*t)+0.360000*sin(0.849950*u+-1.687765*v+2.721417+0.2383*t)+0.216000*sin(2.124198*u+-0.156685*v+1.003669+-0.3045*t)+0.129600*sin(2.903568*u+2.634491*v+0.714222+-0.2939*t);}\nfloat fwv(float u,float v,float t){return 1.000000*sin(0.648580*u+-0.253072*v+3.246774+0.1520*t)+0.600000*sin(1.027598*u+-0.252792*v+3.686964+0.2848*t)+0.360000*sin(1.402674*u+1.294041*v+6.008404+-0.1795*t)+0.216000*sin(2.242919*u+-1.843586*v+4.074942+0.2128*t)+0.129600*sin(3.567038*u+2.627849*v+1.839219+0.2983*t);}\nfloat fhh(float u,float v,float t){return 1.000000*sin(0.505787*u+-0.425923*v+6.116431+-0.1825*t)+0.600000*sin(0.755424*u+-0.250129*v+1.972832+-0.1564*t)+0.360000*sin(1.057915*u+0.690979*v+3.676687+0.2920*t)+0.216000*sin(1.562155*u+-0.073225*v+4.858643+0.1407*t)+0.129600*sin(2.141213*u+-1.692231*v+4.441993+0.1778*t)+0.077760*sin(3.195566*u+-0.657863*v+0.570844+0.2603*t)+0.046656*sin(4.568231*u+1.201855*v+5.852560+-0.2077*t);}\nfloat heightAt(float u,float v,float t){\n  float uw=u+0.55*fwu(u,v,t*0.6);\n  float vw=v+0.35*fwv(u,v,t*0.6);\n  float h=0.55*fhh(uw,vw,t);\n  float e=0.09;\n  float te=clamp((e-v)/e,0.0,1.0);\n  float be=clamp((v-(1.0-e))/e,0.0,1.0);\n  return h-0.45*(te*te+be*be);\n}\nfloat gss(float x,float c,float w){float d=(x-c)/w;return exp(-d*d);}\nfloat spec(vec3 r,vec3 d,float plo,float alo,float phi,float ahi){\n  float s=clamp(dot(r,normalize(d)),0.0,1.0);\n  return pow(s,phi)*ahi+pow(s,plo)*alo;\n}\nvoid main(){\n  float H=uRes.y;\n  float u=gl_FragCoord.x/H;\n  float v=1.0-gl_FragCoord.y/H;\n  float t=uTime;\n  float eps=1.0/H;\n  float gx=(heightAt(u+eps,v,t)-heightAt(u-eps,v,t))/(2.0*eps);\n  float gy=(heightAt(u,v+eps,t)-heightAt(u,v-eps,t))/(2.0*eps);\n  vec3 n=normalize(vec3(-gx*0.9,-gy*0.9,1.0));\n  vec3 view=vec3(0.0,0.0,-1.0);\n  vec3 r=view-2.0*dot(view,n)*n;\n  float up=-r.y+0.16;\n\n  vec3 skyHi=vec3(0.50,0.70,0.94), skyLo=vec3(0.96,0.98,1.00);\n  vec3 flNear=vec3(0.22,0.24,0.27), flFar=vec3(0.84,0.86,0.90);\n  vec3 sky=mix(skyLo,skyHi,pow(clamp(up/0.9,0.0,1.0),0.8));\n  vec3 fl=mix(flNear,flFar,pow(clamp(-up/0.28,0.0,1.0),0.6));\n  float k=0.5+0.5*tanh_(up/0.025);\n  vec3 env=mix(fl,sky,k);\n  float lights=1.0*gss(up,0.05,0.035)+0.9*gss(up,0.82,0.08)+0.7*gss(up,-0.7,0.07)+0.8*gss(up,0.32,0.05)+0.6*gss(up,0.62,0.07)+0.45*gss(up,-0.42,0.05);\n  float flags=0.45*gss(up,0.18,0.04)+0.55*gss(up,0.48,0.035)+0.5*gss(up,-0.2,0.06);\n  env=mix(env,vec3(0.05,0.06,0.07),clamp(flags,0.0,0.9));\n  env=mix(env,vec3(1.0),clamp(lights,0.0,1.0));\n  env+=vec3(spec(r,vec3(0.35,-0.55,0.76),40.0,0.25,300.0,3.0));\n  env+=vec3(spec(r,vec3(-0.45,-0.30,0.84),70.0,0.55,700.0,1.6));\n  env+=vec3(spec(r,vec3(0.15,0.40,0.90),80.0,0.45,800.0,1.3));\n  env+=vec3(spec(r,vec3(0.70,0.10,0.70),60.0,0.40,600.0,1.2));\n  float fres=0.82+0.18*pow(1.0-clamp(n.z,0.0,1.0),2.0);\n  vec3 c=env*fres;\n  float lum=dot(c,vec3(0.299,0.587,0.114));\n  c=mix(vec3(lum),c,0.6);\n  c=pow(clamp(c,0.0,1.0),vec3(1.0/1.12));\n  gl_FragColor=vec4(c,1.0);\n}\n';
  function sh(type, src) { var s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; } return s; }
  var vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
  if (!vs || !fs) return function () {};
  var pr = gl.createProgram(); gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return function () {};
  gl.useProgram(pr);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var uRes = gl.getUniformLocation(pr, 'uRes'), uTime = gl.getUniformLocation(pr, 'uTime');
  var visible = true, raf = 0, last = 0, t0 = performance.now(), stopped = false;
  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
    if (w && h && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, canvas.width, canvas.height);
  }
  function frame(now) {
    if (stopped) return;
    raf = requestAnimationFrame(frame);
    if (!visible || document.hidden || now - last < 1000 / fps) return;
    last = now; size();
    gl.uniform2f(uRes, canvas.width, canvas.height);
    gl.uniform1f(uTime, (now - t0) / 1000 * speed);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    canvas.style.opacity = '1';
  }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }) : null;
  if (io) io.observe(canvas);
  raf = requestAnimationFrame(frame);
  return function () { stopped = true; cancelAnimationFrame(raf); if (io) io.disconnect(); };
}
