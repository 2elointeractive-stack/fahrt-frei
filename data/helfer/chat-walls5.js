/* Fahrt frei – Chat-Hintergründe, Satz 5 (14.12.2026) · 2Elo Interactive
   Materialien und Licht: jedes Bild wird einmal auf dem Gerät berechnet (WebGL), genau in der Auflösung des Bildschirms.
   Danach steht es still – kein Aufwand beim Scrollen. A/B = Farben des App-Designs, D = dunkel (1) oder hell (0).
   Alle Motive rechnen in einem Feld von 390 × 844 Einheiten (Mitte bleibt Mitte, größere Bildschirme sehen mehr Rand). */
'use strict';
const W5 = (() => {
  const HEAD = `precision highp float;
uniform vec2 R; uniform float D; uniform vec3 A; uniform vec3 B; uniform float S;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
/* Zufallswerte der Gitterpunkte kommen aus einer Tabelle (tabellen() unten), nicht aus hash(): hash() ist so empfindlich, dass der Grafikchip
   im Handy denselben Punkt von zwei Nachbarn aus verschieden ausrechnet - dann laufen Risse durch das Bild (14.12.2026). */
uniform highp sampler2D N1; uniform highp sampler2D N2;
vec2 hash2(vec2 p){return texture2D(N2,(p+64.5)/256.).xy;}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec4 h=texture2D(N1,(i+64.5)/256.);
 return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
float fbm3(vec2 p){float s=0.,a=.5;for(int i=0;i<3;i++){s+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
float sq(float x){return x*x;}
float blob(vec2 p,vec2 c,vec2 r){vec2 d=(p-c)/r;return exp(-dot(d,d));}
vec3 hell(vec3 c,float t){return mix(c,vec3(1.),t);}
vec3 tief(vec3 c,float t){return mix(c,vec3(.012,.016,.04),t);}
vec3 AB(float t){return mix(A,B,clamp(t,0.,1.));}
/* Voronoi: x = Abstand zum Rand, yz = Kennung der Zelle */
vec3 voro(vec2 x){vec2 n=floor(x),f=fract(x),mg=vec2(0.),mr=vec2(0.);float md=8.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j)),r=g+.1+.8*hash2(n+g)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=g;}}
 md=8.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 g=mg+vec2(float(i),float(j)),r=g+.1+.8*hash2(n+g)-f;if(dot(mr-r,mr-r)>.00001)md=min(md,dot(.5*(mr+r),normalize(r-mr)));}
 return vec3(md,floor(n+mg+.5));}
`;
  const MAIN = `
void main(){vec3 c=vec3(0.);
 for(int j=0;j<2;j++)for(int i=0;i<2;i++){vec2 f=gl_FragCoord.xy+vec2(float(i),float(j))*.5-.25;
  vec2 p=(vec2(f.x,R.y-f.y)-.5*R)/S+vec2(195.,422.);c+=clamp(scene(p),0.,1.);}
 c*=.25;c+=(hash(gl_FragCoord.xy*.731)-.5)/170.;gl_FragColor=vec4(c,1.);}`;

  const ALL = [
    { n: 'Riffelglas', acc: 1, d: 'Geriffeltes Glas, dahinter leuchten die Farben deines Designs. Jede Rille bricht das Licht ein Stück anders.', s: `
vec3 hinten(vec2 q){vec3 c=mix(vec3(.945,.95,.975),vec3(.020,.024,.052),D);float k=mix(.66,.80,D);
 c=mix(c,mix(hell(A,.22),tief(A,.12),D),k*blob(q,vec2(40.,170.),vec2(190.,210.)));
 c=mix(c,mix(hell(B,.18),tief(B,.15),D),k*blob(q,vec2(350.,420.),vec2(170.,220.)));
 c=mix(c,mix(hell(AB(.5),.30),tief(AB(.5),.40),D),k*blob(q,vec2(60.,730.),vec2(210.,180.)));
 vec2 o=(q-vec2(212.,330.))/vec2(128.,150.);float r=length(o);float v=clamp(.5-o.y*.5-o.x*.2,0.,1.);
 vec3 so=mix(mix(hell(B,.55),vec3(1.),v),mix(tief(B,.55),hell(A,.45),v),D);c=mix(c,so,mix(.85,.78,D)*smoothstep(1.,.62,r));return c;}
vec3 scene(vec2 p){float w=24.,x=p.x+p.y*.12,u=fract(x/w)-.5;vec2 q=vec2(p.x-sin(u*3.1416)*46.,p.y+(p.x-195.)*.0);
 vec3 c=hinten(q);float e=abs(u);c*=1.-mix(.09,.40,D)*smoothstep(.18,.5,e);
 c+=mix(.14,.085,D)*exp(-sq((u+.24)/.055))+mix(.07,.03,D)*exp(-sq((u-.36)/.03));return c;}` },

    { n: 'Lichtband', acc: 1, d: 'Breite Bänder drehen sich durch den Raum, mit feinen Fasern und heller Kante.', s: `
vec3 scene(vec2 p){vec2 q=rot(.80)*(p-vec2(195.,422.));vec3 c=mix(vec3(.955,.96,.98),vec3(.016,.018,.042),D);
 c=mix(c,mix(hell(B,.66),tief(B,.70),D),blob(p,vec2(350.,150.),vec2(230.,260.)));
 c=mix(c,mix(hell(A,.66),tief(A,.72),D),blob(p,vec2(40.,720.),vec2(230.,260.)));
 for(int i=0;i<9;i++){float k=float(i),x=q.x/195.;
  float y=-330.+k*74.+58.*sin(x*.95+k*.30+.5)+24.*sin(x*1.9-k*.42);float w=64.+20.*sin(x*1.2+k*.55);
  float v=(q.y-y)/w;float sh=(q.y-y-w)/58.;c*=1.-mix(.13,.62,D)*step(0.,sh)*exp(-sh*2.2);
  float a=smoothstep(1.,1.-1.3/w,abs(v));vec3 col=AB(k/8.+.18*sin(x*1.3+k));
  float li=.5+.5*cos((v+.42+.35*sin(x*1.1+k*.5))*2.5);li=li*li*(3.-2.*li);
  vec3 cd=mix(tief(col,.88),tief(col,.42),li),cl=mix(hell(col,.40),hell(col,.90),li);vec3 cc=mix(cl,cd,D);
  cc+=sin(v*w*.9)*mix(.010,.013,D);float kt=(1.-abs(v))*w;cc=mix(cc,mix(vec3(1.),hell(col,.55),D),smoothstep(2.2,.3,kt)*step(v,0.)*.85);
  c=mix(c,cc,a);}
 return c;}` },

    { n: 'Perlmutt', d: 'Schimmernde Innenseite einer Muschel – weiche Wellen, deren Farbe mit dem Lichtwinkel wechselt.', s: `
float hh(vec2 q){vec2 w=vec2(fbm3(q*.9),fbm3(q*.9+7.7));return fbm3(q*.8+w*1.6);}
vec3 scene(vec2 p){vec2 q=rot(.5)*p/vec2(390.,230.);float e=.012,h=hh(q);vec2 g=vec2(hh(q+vec2(e,0.))-h,hh(q+vec2(0.,e))-h)/e;
 vec3 n=normalize(vec3(-g*.80,1.));float ph=h*1.9+n.x*.45+n.y*.30+.12;
 vec3 ir=.5+.5*cos(6.2832*(ph*vec3(.92,1.,1.08)+vec3(.02,.36,.66)));ir=mix(vec3(dot(ir,vec3(.34))),ir,.80);
 float li=clamp(dot(n,normalize(vec3(-.45,-.6,.75))),0.,1.),sp=pow(li,30.);
 vec3 l=mix(vec3(.945,.94,.95),ir,.20)*(.82+.23*li)+sp*.20;
 vec3 pl=mix(vec3(.30,.34,.50),ir*vec3(.64,.44,.90)+vec3(.05,.06,.14),.55);
 vec3 d=pl*(.10+.72*li*li*li)+sp*vec3(.26,.27,.36);return mix(l,d,D);}` },

    { n: 'Flüssigmetall', d: 'Poliertes Metall, das langsam verläuft. Ruhig in der Fläche, scharf an den Kanten der Spiegelung.', s: `
float hm(vec2 q){vec2 w=vec2(noise(q*.9+2.),noise(q*.9+9.));return noise(q*.75+w*1.5)+.25*noise(q*1.7+w*2.);}
vec3 scene(vec2 p){vec2 q=rot(-.45)*p/vec2(235.,150.);float e=.01,h=hm(q);vec2 g=vec2(hm(q+vec2(e,0.))-h,hm(q+vec2(0.,e))-h)/e;
 vec3 n=normalize(vec3(-g*1.1,1.));float t=n.y*1.15+n.x*.5+.1;
 float r=.5+.5*sin(t*7.2);r=smoothstep(.04,.96,r);float r2=.5+.5*sin(t*15.+1.3);
 float li=clamp(dot(n,normalize(vec3(-.4,-.7,.6))),0.,1.);float v=r*.72+r2*.10+pow(li,18.)*.35;
 vec3 d=mix(vec3(.018,.021,.034),vec3(.37,.40,.48),v*v);d+=A*.05*(1.-v);
 vec3 l=mix(vec3(.69,.715,.76),vec3(.985,.988,.995),sqrt(clamp(v,0.,1.)));return mix(l,d,D);}` },

    { n: 'Marmor', d: 'Geschliffener Stein mit feinen Goldadern. Hell wie Carrara, dunkel wie Nero Marquina.', s: `
float mh(vec2 q){vec2 u=vec2(fbm(q*.8+1.3),fbm(q*.8+8.1));return fbm3(q*.6+u*1.35);}
float ader(vec2 q,float lv){float e=.004,h=mh(q);vec2 g=vec2(mh(q+vec2(e,0.))-h,mh(q+vec2(0.,e))-h)/e;return abs(h-lv)/max(length(g),.22);}
vec3 scene(vec2 p){vec2 q=rot(.95)*p/vec2(330.,215.);vec2 u=vec2(fbm(q*1.4),fbm(q*1.4+5.2));float cl=fbm(q*1.2+u*2.2);
 vec3 c=mix(mix(vec3(.815,.825,.85),vec3(.975,.972,.965),smoothstep(.28,.62,cl)),mix(vec3(.018,.019,.026),vec3(.115,.12,.148),smoothstep(.40,.78,cl)),D);
 float k=260.;float a1=ader(q+2.,.47)*k,a2=ader(q*1.5+6.,.50)*k/1.5,a3=ader(q*2.3+11.,.46)*k/2.3;
 float m2=smoothstep(.34,.66,noise(q*1.7+12.)),m3=smoothstep(.46,.72,noise(q*2.2+31.));
 vec3 gr=mix(vec3(.52,.54,.59),vec3(.66,.68,.74),D);
 c=mix(c,gr,(1.-smoothstep(.2,1.5,a2))*.50*m2+exp(-a2*.10)*.13*m2);c=mix(c,gr,(1.-smoothstep(.1,1.,a3))*.36*m3);
 float w=.35+2.3*sq(noise(p/52.+3.));float gl=noise(p*.10)*.65+noise(p*.45)*.35;vec3 go=mix(vec3(.60,.42,.17),vec3(1.,.88,.60),smoothstep(.25,.75,gl));
 float fade=smoothstep(.22,.46,noise(q*1.1+40.));c=mix(c,mix(vec3(.66,.62,.58),vec3(.20,.17,.13),D),exp(-a1*.09)*.34*fade);
 return mix(c,go,(1.-smoothstep(w-.3,w+.6,a1))*fade);}` },

    { n: 'Kintsugi', acc: 1, d: 'Zerbrochene Keramik, mit Gold wieder zusammengesetzt – japanische Handwerkskunst in deinen Farben.', s: `
vec3 scene(vec2 p){vec2 q=p+10.*(vec2(fbm3(p/46.),fbm3(p/46.+9.))-.5)+26.*(vec2(noise(p/170.),noise(p/170.+4.))-.5);
 vec3 v=voro(q/152.+vec2(.35,.1));float d=v.x*152.,id=hash(v.yz+3.),id2=hash(v.yz+9.);
 float gz=fbm(p/vec2(90.,120.)+id*9.);vec2 dir=vec2(cos(id*6.28),sin(id*6.28));float sl=dot(p-vec2(195.,422.),dir)/420.;
 vec3 ton=AB(.25+.5*id2);vec3 l=mix(hell(ton,.80),hell(ton,.60),.35*id+.35*gz+.35*sl+.1);vec3 k=mix(tief(ton,.86),tief(ton,.62),.45*id+.5*gz+.4*sl-.05);
 vec3 c=mix(l,k,D);c+=(hash(floor(p*1.3))-.5)*.012;
 float sp=smoothstep(.986,1.,noise(p*.33+id*40.));c=mix(c,mix(hell(ton,.30),hell(ton,.2),D),sp*.5);
 float w=1.5+1.9*noise(p/38.);c*=1.-mix(.20,.45,D)*(1.-smoothstep(w,w+7.,d));c+=mix(.06,.035,D)*smoothstep(3.5,0.,abs(d-w-5.));
 float m=1.-smoothstep(w-.5,w+.5,d);float gl=.5+.5*sin(p.x*.055+p.y*.085+noise(p*.07)*5.);
 vec3 go=mix(vec3(.56,.38,.13),vec3(1.,.88,.60),gl*.85+.15*(1.-d/w));return mix(c,go,m);}` },

    { n: 'Lichtwasser', acc: 1, d: 'Sonnenlicht tanzt durch klares Wasser auf den Grund. Feine Lichtnetze, unten wird es tiefer.', s: `
float ka(vec2 uv){vec2 p=mod(uv*6.2832,6.2832)-250.,i=p;float c=1.;for(int n=0;n<5;n++){float t=21.4*(1.-3.5/float(n+1));
  i=p+vec2(cos(t-i.x)+sin(t+i.y),sin(t-i.y)+cos(t+i.x));c+=1./length(vec2(p.x/(sin(i.x+t)/.005),p.y/(cos(i.y+t)/.005)));}
 c/=5.;c=1.17-pow(c,1.4);return clamp(pow(abs(c),8.),0.,1.);}
vec3 scene(vec2 p){float y=clamp(p.y/844.,0.,1.);vec2 w=vec2(noise(p/210.),noise(p/210.+5.))-.5,q=p+w*150.+10.*vec2(noise(p/60.+2.),noise(p/60.+8.));
 float k=ka(rot(.35)*q/470.+.13),k2=ka(rot(-.8)*q/290.+.4);float mi=smoothstep(.35,.65,noise(p/260.+3.));float s=k*mix(1.,.35,mi)+k2*mix(.25,.8,mi);
 float f=mix(1.,.30,smoothstep(0.,1.,y));vec3 c=mix(mix(hell(A,.80),hell(AB(.7),.60),y),mix(tief(A,.52),tief(AB(.85),.90),y),D);
 c+=mix((vec3(1.)-c)*.95*smoothstep(.10,.95,s),hell(A,.45)*.58*s,D)*f;
 float st=pow(.5+.5*sin((p.x+p.y*.42)*.024+noise(vec2((p.x+p.y*.42)/34.,1.))*4.),3.);c+=mix(.07,.06,D)*st*(1.-y)*(1.-y);return c;}` },

    { n: 'Tinte', acc: 1, d: 'Zwei Farben Tinte lösen sich in Wasser auf – zarte Schleier, nie ganz gleich.', s: `
vec3 scene(vec2 p){vec2 q=(p-vec2(195.,422.))/vec2(250.,280.)+3.;vec2 a=vec2(fbm(q+vec2(0.,1.)),fbm(q+vec2(5.2,1.3)));
 vec2 b=vec2(fbm(q+3.6*a+vec2(1.7,9.2)),fbm(q+3.6*a+vec2(8.3,2.8)));float f=fbm(q+3.4*b);
 float de=smoothstep(.34,.82,f),fa=smoothstep(.50,.72,length(b));
 vec3 ti=mix(A,B,smoothstep(.36,.66,a.y+.35*(b.x-.5)));
 vec3 l=mix(vec3(.972,.974,.985),hell(ti,.34),de*.72);l=mix(l,ti,sq(de)*.34);l=mix(l,hell(ti,.80),fa*.35);
 vec3 k=mix(vec3(.016,.018,.042),ti*.62,de*de*.95);k+=hell(ti,.25)*pow(de,5.)*.28;k=mix(k,tief(ti,.80),fa*.45);return mix(l,k,D);}` },

    { n: 'Lichtlinien', acc: 1, d: 'Feine Leuchtfäden spannen eine fließende Fläche auf, wie Langzeitbelichtung.', s: `
vec3 scene(vec2 p){vec3 c=mix(mix(vec3(.965,.97,.985),hell(B,.82),p.y/844.),mix(vec3(.016,.018,.042),tief(B,.88),p.y/844.),D);
 c=mix(c,mix(hell(A,.72),tief(A,.74),D),.8*blob(p,vec2(250.,430.),vec2(230.,210.)));
 vec2 q=rot(.30)*(p-vec2(195.,422.));float x=q.x/195.;vec3 g=vec3(0.);float al=0.;
 for(int i=0;i<52;i++){float k=float(i)/51.,z=k*2.-1.;
  float en=.34+.66*sq(sin(x*1.15+.6));float y=z*235.*en+46.*sin(x*2.1+z*1.9)+30.*sin(x*3.4-z*2.6+1.2)*(1.-abs(z)*.4);
  float y2=z*235.*(.34+.66*sq(sin((x+.01)*1.15+.6)))+46.*sin((x+.01)*2.1+z*1.9)+30.*sin((x+.01)*3.4-z*2.6+1.2)*(1.-abs(z)*.4);
  float sl=(y2-y)/1.95,d=abs(q.y-y)/sqrt(1.+sl*sl);float br=.30+.70*sq(sin(x*1.4+z*3.+.8));
  float li=smoothstep(1.05,.25,d)*br;float ha=exp(-d*.42)*.13*br;vec3 co=AB(k+.25*sin(x*2.));
  g+=mix(hell(co,.05),hell(co,.28),D)*(li*.85+ha);al+=li*.62+ha*.45;}
 return mix(mix(c,mix(A,B,.5+.5*sin(x*1.5+q.y*.006)),clamp(al,0.,.85)*.72),c+g*.80,D);}` },

    { n: 'Höhenlinien', acc: 1, d: 'Feine Landkartenlinien über sanften Höhenstufen. Jede fünfte Linie ist kräftiger, wie auf echten Karten.', s: `
float hz(vec2 p){vec2 q=p/250.+vec2(2.3,.6);vec2 w=vec2(noise(q*1.2),noise(q*1.2+6.));return noise(q+w*.9)*.72+noise(q*2.1+w)*.28;}
vec3 scene(vec2 p){float h=hz(p),e=1.5;vec2 g=vec2(hz(p+vec2(e,0.))-hz(p-vec2(e,0.)),hz(p+vec2(0.,e))-hz(p-vec2(0.,e)))/(2.*e);
 float N=26.,v=h*N,gl=max(length(g)*N,.004);float st=floor(v)/N;float d=abs(fract(v)-.5);d=(.5-d)/gl;float nr=floor(v+.5);float dick=step(mod(nr,5.),.5);
 vec3 c=mix(mix(hell(A,.90),hell(AB(.8),.58),smoothstep(.15,.85,st)),mix(tief(A,.93),tief(AB(.8),.60),smoothstep(.15,.85,st)),D);
 float li=dot(normalize(vec3(-g*60.,1.)),normalize(vec3(-.5,-.6,.8)));c*=mix(.90,.72,D)+mix(.14,.40,D)*li;
 float up=fract(v)/gl;c*=1.-mix(.07,.22,D)*exp(-up*.28);
 float ln=1.-smoothstep(.35+dick*.55,.95+dick*.6,d);c=mix(c,mix(AB(h),hell(AB(h),.35),D),ln*(dick>.5?.80:.36));return c;}` },

    { n: 'Faltpapier', acc: 1, d: 'Gefaltetes Papier aus vielen Dreiecken. Licht von oben links gibt jeder Fläche ihren eigenen Ton.', s: `
float vh(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}
vec3 scene(vec2 p){float s=112.;vec2 q=rot(-.21)*(p-vec2(195.,422.))+vec2(700.);vec2 k=vec2(q.x+q.y*.57735,q.y*1.1547)/s;
 vec2 i=floor(k),f=fract(k);float t=step(f.y,f.x);vec2 a=i,b=i+(t>.5?vec2(1.,0.):vec2(0.,1.)),c=i+1.;
 float ha=vh(a),hb=vh(b),hc=vh(c);vec2 P=vec2(a.x-a.y*.5,a.y*.866),Q=vec2(b.x-b.y*.5,b.y*.866),T=vec2(c.x-c.y*.5,c.y*.866);
 vec3 n=normalize(cross(vec3(Q-P,(hb-ha)*.60),vec3(T-P,(hc-ha)*.60)));if(n.z<0.)n=-n;
 float li=dot(n,normalize(vec3(-.55,-.65,.70)));vec3 w=t>.5?vec3(1.-f.x,f.x-f.y,f.y):vec3(1.-f.y,f.y-f.x,f.x);float m=min(w.x,min(w.y,w.z))*s*.866;
 float h=w.x*ha+w.y*hb+w.z*hc;vec3 ton=AB(p.y/844.*.9+.05);
 vec3 l=mix(hell(ton,.50),hell(ton,.94),smoothstep(.15,1.,li));vec3 d=mix(tief(ton,.93),tief(ton,.45),smoothstep(.20,1.05,li));
 vec3 x=mix(l,d,D);x*=1.+(h-.5)*mix(.09,.34,D);x+=(1.-smoothstep(.1,1.1,m))*mix(.15,.06,D);x*=1.-mix(.06,.20,D)*exp(-m*.13);
 x*=1.+(noise(p*1.9)-.5)*.035+(noise(p*vec2(.35,1.1))-.5)*.03;return x;}` },

    { n: 'Zengarten', d: 'Geharkter Sand zieht Kreise um drei Steine. Sehr ruhig, ideal zum Lesen.', s: `
float el(vec2 p,vec2 c,vec2 r,float a){vec2 q=rot(a)*(p-c);q+=3.*(vec2(noise(q/22.+c),noise(q/22.+c+5.))-.5);float k=length(q/r);return (k-1.)*min(r.x,r.y)*mix(1.,.9,step(1.,k));}
float feld(vec2 p){vec3 s=vec3(el(p,vec2(290.,212.),vec2(50.,36.),.3),el(p,vec2(92.,604.),vec2(64.,44.),-.35),el(p,vec2(168.,664.),vec2(25.,19.),.5));return min(s.x,min(s.y,s.z));}
float sand(vec2 p){float a=el(p,vec2(290.,212.),vec2(50.,36.),.3),b=min(el(p,vec2(92.,604.),vec2(64.,44.),-.35),el(p,vec2(168.,664.),vec2(25.,19.),.5));
 float d=min(a,b),R0=70.;float l=p.y+13.*sin(p.x*.017+.6)+6.*sin(p.x*.031+2.);float u=d<R0?d:l;float w=8.75;float f=abs(fract(u/w)-.5)*2.;
 float h=sqrt(max(0.,1.-sq(f-0.)*.96));h*=smoothstep(0.,2.5,abs(d-R0));return h;}
vec3 scene(vec2 p){float d=feld(p),e=.8;float h=sand(p);vec2 g=vec2(sand(p+vec2(e,0.))-sand(p-vec2(e,0.)),sand(p+vec2(0.,e))-sand(p-vec2(0.,e)))/(2.*e);
 vec3 n=normalize(vec3(-g*1.5,1.));float li=dot(n,normalize(vec3(-.5,-.7,.8)));
 vec3 b=mix(vec3(.915,.885,.835),vec3(.205,.212,.240),D);vec3 c=b*(mix(.66,.40,D)+mix(.42,.78,D)*li);
 float ko=noise(p*2.6)*.6+hash(floor(p*2.4))*.4;c*=1.+(ko-.5)*mix(.065,.20,D);c*=1.+(fbm3(p/170.)-.45)*mix(.10,.35,D);
 float sh=feld(p-vec2(9.,13.));c*=1.-mix(.42,.65,D)*(1.-smoothstep(-8.,17.,sh));
 float m=1.-smoothstep(-.8,.6,d);float kr=clamp(-d/24.,0.,1.);float e2=1.5;vec2 gd=vec2(feld(p+vec2(e2,0.))-feld(p-vec2(e2,0.)),feld(p+vec2(0.,e2))-feld(p-vec2(0.,e2)))/(2.*e2);
 vec3 ns=normalize(vec3(gd*(1.-kr)*1.2,.55+kr));float ls=clamp(dot(ns,normalize(vec3(-.5,-.65,.6))),0.,1.);
 vec3 st=mix(vec3(.30,.31,.335),vec3(.060,.064,.080),D)*(.50+mix(.85,1.9,D)*ls)+ (fbm(p/9.)-.5)*mix(.10,.05,D);return mix(c,st,m);}` },

    { n: 'Art déco', acc: 1, d: 'Goldene Fächer in strenger Ordnung, wie in einem Grandhotel der 20er-Jahre.', s: `
vec3 scene(vec2 p){float w=97.5,r=w*.5,hgt=r*.5;vec2 q=p+vec2(0.,20.);float row=floor(q.y/hgt);vec2 c=vec2(0.);float d=9.,rr=0.;
 for(int j=3;j>=0;j--){float o=row+float(j);float off=mod(o,2.)*r;vec2 k=vec2((floor((q.x-off)/w+.5))*w+off,o*hgt);float l=length(q-k);if(l<r&&q.y<=k.y+.001){c=k;d=l/r;rr=o;}}
 vec2 v=q-c;float an=atan(v.x,-v.y);float px=1./r;float li=0.;
 li=max(li,1.-smoothstep(.0,1.4*px,abs(d-.972)-.45*px));li=max(li,1.-smoothstep(0.,1.2*px,abs(d-.885)-.1*px));li=max(li,1.-smoothstep(0.,1.2*px,abs(d-.36)-.2*px));
 float nn=9.,sa=abs(fract(an/3.14159*nn)-.5)/nn*3.14159*d*r;sa=(.5/nn*3.14159*d*r)-sa;float strahl=(1.-smoothstep(.25,1.05,sa))*step(.36,d)*step(d,.885);li=max(li,strahl*.75);
 li=max(li,(1.-smoothstep(.10,.10+1.6*px,d)));
 float lt=.5+.5*blob(p,vec2(120.,230.),vec2(260.,330.))-.15;vec3 gr=mix(mix(hell(A,.86),hell(AB(.8),.70),p.y/844.),mix(tief(A,.80),tief(AB(.8),.90),p.y/844.),D);
 gr*=mix(.955,.78,D)+mix(.07,.42,D)*(1.-d);float gl=.5+.5*sin((p.x*.8+p.y)*.012+hash(c)*1.2);
 vec3 go=mix(mix(vec3(.70,.53,.27),vec3(.88,.73,.46),gl),mix(vec3(.46,.33,.14),vec3(.98,.84,.55),gl),D);return mix(gr,go,li*mix(.62,.30+.55*lt,D));}` },

    { n: 'Terrazzo', acc: 1, d: 'Geschliffener Boden mit Steinsplittern in deinen Farben, Creme und Graphit.', s: `
vec3 stein(float h){vec3 w=mix(vec3(.80,.72,.60),vec3(.56,.50,.43),D),g=mix(vec3(.36,.38,.43),vec3(.36,.39,.46),D),k=mix(vec3(.995),vec3(.56,.56,.56),D);
 if(h<.22)return mix(hell(A,.12),A*.66,D);if(h<.40)return mix(hell(B,.12),B*.66,D);if(h<.56)return mix(hell(A,.55),tief(A,.45),D);if(h<.70)return w;if(h<.86)return k;return g;}
vec3 lage(vec3 c,vec2 p,float s,float pr,float gap,float seed){vec2 q=rot(seed)*p+seed*90.;q+=s*.10*(vec2(noise(p/s*3.+seed),noise(p/s*3.+seed+7.))-.5);vec3 v=voro(q/s);
 float h=hash(v.yz+seed*13.),g=gap*(1.+1.4*hash(v.yz+seed*5.+2.));if(h>pr)return c;float d=v.x*s-g;float m=smoothstep(-.35,.45,d);
 vec3 t=stein(hash(v.yz*1.3+seed+21.));t*=.93+.14*fbm3(p/7.+h*50.);t=mix(t,t*1.06,smoothstep(0.,6.,d));return mix(c*(1.-.10*(1.-m)*smoothstep(-2.4,-.3,d)),t,m);}
vec3 scene(vec2 p){vec3 c=mix(vec3(.953,.940,.918),vec3(.072,.078,.102),D);c*=1.+(fbm3(p/5.)-.45)*mix(.03,.16,D);
 c=lage(c,p,15.,.36,2.6,1.7);c=lage(c,p,34.,.40,5.,.6);c=lage(c,p,76.,.46,10.,2.9);c*=1.+mix(.035,.14,D)*(blob(p,vec2(110.,200.),vec2(260.,300.))-.4);return c;}` },

    { n: 'Punktwelle', acc: 1, d: 'Tausende Punkte werden größer und kleiner und formen zusammen eine Welle.', s: `
vec3 scene(vec2 p){vec3 c=mix(mix(vec3(.972,.976,.99),hell(B,.84),p.y/844.),mix(vec3(.018,.02,.046),tief(B,.86),p.y/844.),D);
 c=mix(c,mix(hell(A,.76),tief(A,.74),D),.8*blob(p,vec2(290.,300.),vec2(240.,250.)));
 float s=10.5;mat2 M=rot(.5236);vec2 q=M*p;vec2 o=(floor(q/s)+.5)*s;vec2 w=o*M;float x=w.x/390.,y=w.y/844.;
 float f=0.;for(int i=0;i<3;i++){float k=float(i);float yy=.20+k*.29+.085*sin(x*4.6+k*2.1)+.045*sin(x*8.3-k*1.4);float d=(y-yy)/(.085+.035*sin(x*3.+k*2.));f=max(f,(d>0.?exp(-d*d*1.1):exp(-d*d*9.))*(.95-.12*k));}
 float rd=s*(.05+.40*f);float d=length(q-o);float m=1.-smoothstep(rd-.45,rd+.45,d);vec3 co=AB(.1+.8*y+.2*sin(x*3.));
 return mix(c,mix(hell(co,.24),mix(tief(co,.35),hell(co,.12),f),D),m*mix(.28+.40*f,.30+.52*f,D));}` },
  ];

  /* ---------- Zeichnen ---------- */
  let cv = null, gl = null, tot = false; const prog = {};
  /* 256 x 256 Zufallswerte, dieselbe Formel wie hash() im Bildprogramm, aber einmal und auf jedem Gerät gleich gerechnet.
     N1: die vier Ecken jeder Kachel · N2: zwei Werte je Punkt (Lage der Steine in voro) */
  const tabellen = () => { const r = Math.fround, fr = (x) => r(x - Math.floor(x));
    const hash = (x, y) => { x = fr(r(r(x) * r(123.34))); y = fr(r(r(y) * r(456.21))); const d = r(r(x * r(x + r(45.32))) + r(y * r(y + r(45.32)))); x = r(x + d); y = r(y + d); return fr(r(x * y)); };
    const h = new Uint8Array(65536), n1 = new Uint8Array(262144), n2 = new Uint8Array(262144);
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const k = j * 256 + i; h[k] = n2[k * 4] = Math.round(hash(i - 64, j - 64) * 255); n2[k * 4 + 1] = Math.round(hash(i - 64 + 17.31, j - 64 + 17.31) * 255); n2[k * 4 + 3] = 255; }
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const k = (j * 256 + i) * 4, a = (i + 1) & 255, b = ((j + 1) & 255) * 256; n1[k] = h[j * 256 + i]; n1[k + 1] = h[j * 256 + a]; n1[k + 2] = h[b + i]; n1[k + 3] = h[b + a]; }
    [n1, n2].forEach((d, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, d);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST); for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.REPEAT); }); };
  const start = () => { if (gl && !gl.isContextLost()) return true; if (tot) return false;
    cv = document.createElement('canvas'); gl = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: false, alpha: false, powerPreference: 'low-power' });
    for (const k in prog) delete prog[k]; if (!gl) { tot = true; return false; }
    tabellen();
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); return true; };
  const holen = (w) => { if (prog[w.n]) return prog[w.n];
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(w.n, gl.getShaderInfoLog(o)); return o; };
    const P = gl.createProgram(); gl.attachShader(P, sh(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}')); gl.attachShader(P, sh(gl.FRAGMENT_SHADER, HEAD + w.s + MAIN));
    gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return null;
    const u = {}; for (const k of ['R', 'D', 'A', 'B', 'S', 'N1', 'N2']) u[k] = gl.getUniformLocation(P, k); return prog[w.n] = { P, u }; };
  const rgb = (h) => { h = String(h).replace('#', ''); if (h.length < 6) h = [...h].map(c => c + c).join(''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };
  /* breite Bildschirme (aufgeklappt, Tablet) zeigen mehr vom Motiv, statt es aufzublasen */
  const mass = (W, H) => Math.max(Math.min(W / 390, H / 844), Math.max(W / 390, H / 844) * .45);
  const ein = (w, W, H, dark, A, B) => { if (!start()) return false; const q = holen(w); if (!q) return false;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } gl.viewport(0, 0, W, H); gl.useProgram(q.P); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.uniform1i(q.u.N1, 0); gl.uniform1i(q.u.N2, 1); gl.uniform2f(q.u.R, W, H); gl.uniform1f(q.u.D, dark ? 1 : 0); gl.uniform3fv(q.u.A, rgb(A)); gl.uniform3fv(q.u.B, rgb(B)); gl.uniform1f(q.u.S, mass(W, H)); return true; };
  /* sofort, in einem Stück (kleine Vorschaubilder) */
  const jetzt = (ziel, w, dark, A, B) => { const W = ziel.width, H = ziel.height; if (!ein(w, W, H, dark, A, B)) return false; gl.disable(gl.SCISSOR_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); ziel.getContext('2d').drawImage(cv, 0, 0); return true; };
  /* in Streifen über mehrere Bilder verteilt (ganzer Bildschirm) – die Oberfläche bleibt dabei flüssig */
  let lauf = 0;
  const nachundnach = (ziel, w, dark, A, B, fertig) => { const id = ++lauf, W = ziel.width, H = ziel.height, N = 10; let i = 0; const g = ziel.getContext('2d');
    (function teil() { if (id !== lauf) return; if (!ein(w, W, H, dark, A, B)) { fertig && fertig(false); return; }
      const y0 = Math.floor(H * i / N), y1 = Math.floor(H * (i + 1) / N); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, y0, W, y1 - y0); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.disable(gl.SCISSOR_TEST);
      g.drawImage(cv, 0, H - y1, W, y1 - y0, 0, H - y1, W, y1 - y0);
      if (++i < N) requestAnimationFrame(teil); else fertig && fertig(true); })(); };
  return { ALL, jetzt, nachundnach };
})();
window.W5 = W5;
