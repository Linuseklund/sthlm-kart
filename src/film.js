import {Vector3} from 'three'

// Roll off before the scene is written into the 8-bit shutter buffer.
// Both value and slope match at the knee, including in the mirror.
export const shoulder=`
 vec3 highlights(vec3 light){
  const float knee=.57;
  if(max(light.r,max(light.g,light.b))<=knee)return light;
  vec3 excess=max(light-knee,vec3(0.));
  return min(light,vec3(knee))+(1.-knee)*(1.-exp(-excess/(1.-knee)));
 }
`

// A direction at infinity depends on camera orientation, never on position.
// Store the centre in UV and focal length in pixels for a round solar disc.
export function projectSun(out,camera,direction,height){
 out.copy(direction).transformDirection(camera.matrixWorldInverse)
 if(out.z>=0)return out.set(0,0,0)
 const p=camera.projectionMatrix.elements
 const x=.5-.5*out.x*p[0]/out.z,y=.5-.5*out.y*p[5]/out.z
 if(x<=0||x>=1||y<=0||y>=1)return out.set(0,0,0)
 return out.set(x,y,height*p[5]*.5)
}

export function filmUniforms(){
 return {sunImage:{value:new Vector3()},grainFrame:{value:0}}
}

export const printFilm=`
 uniform vec3 sunImage;
 uniform float grainFrame;

 float openSky(vec2 uv){
  return step(.9999999,textureLod(frameDepth,uv,0.).r);
 }
 vec3 sunGlow(){
  if(sunImage.z<=0.)return vec3(0.);
  vec2 uv=sunImage.xy;
  float r=length((uv0-uv)*pixels)/sunImage.z;
  if(r>.18)return vec3(0.);
  // Only test the small part of the frame near the sun. Sample across
  // its disc to fade the glow as it passes behind a roof or a tree.
  vec2 delta=.0036*sunImage.z/pixels;
  float visible=.2*(openSky(uv)+openSky(uv+vec2(delta.x,0.))+
   openSky(uv-vec2(delta.x,0.))+openSky(uv+vec2(0.,delta.y))+openSky(uv-vec2(0.,delta.y)));
  vec2 edge=min(uv,1.-uv)*pixels/sunImage.z;
  visible*=smoothstep(0.,.04,min(edge.x,edge.y));
  float halo=(.33*exp(-r/.014)+.12*exp(-r/.061))*(1.-smoothstep(.12,.18,r));
  return visible*halo*vec3(1.,.53,.205);
 }

 vec3 filmColor(vec3 light){
  float y=dot(light,vec3(.2126,.7152,.0722));
  float shade=1.-smoothstep(.045,.255,y);
  float sun=smoothstep(.15,.64,y);
  // Fade both tint and contrast as each channel approaches white.
  // This keeps bright clouds and painted surfaces from clipping again.
  float contrast=mix(-.082,.13,smoothstep(.04,.44,y));
  vec3 tone=vec3(contrast)+shade*vec3(-.175,-.012,.12)+sun*vec3(.31,.03,-.265);
  vec3 lift=mix(vec3(.0025),vec3(.001,.0045,.008),smoothstep(.0,.032,y));
  vec3 c=light+(tone*light+lift*shade)*(1.-light);
  c+=sunGlow()*(1.-c);
  vec2 edge=uv0*2.-1.;
  float radius2=dot(edge,edge)*.5;
  return c*(1.-.255*radius2*(.42+.58*radius2));
 }

 // Monochromatic grain in display space, with less amplitude at both
 // ends of the tonal range. A new pattern at 24 Hz, independent of FPS.
 float filmGrain(vec3 color){
  vec3 p=fract(vec3(gl_FragCoord.xy,grainFrame)*vec3(.1031,.1030,.0973));
  p+=dot(p,p.yzx+33.33);
  float n=fract((p.x+p.y)*p.z)-.5;
  float y=dot(color,vec3(.2126,.7152,.0722));
  return n*(.005+.016*max(0.,4.*y*(1.-y)));
 }
`
