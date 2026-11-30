uniform sampler2D iChannel0;
uniform sampler2D iChannel1;
uniform sampler2D iChannel2;
uniform sampler2D iChannel3;
uniform float iTime;
uniform vec4 iMouse;
uniform vec2 iResolution;
out vec4 C;
#define MAX_STEPS 200
#define MAX_DIST 150.
#define SURF_DIST .01
#define EPSILON .01
#define BOUND_MARGIN 0.5
#define toDegrees 180/PI
#define PI 3.14159265359
float dot2( in vec2 v ) { return dot(v,v); }
float dot2( in vec3 v ) { return dot(v,v); }
float ndot( in vec2 a, in vec2 b ) { return a.x*b.x - a.y*b.y; }

uniform vec3 spaceship_position;
uniform mat4 spaceship_rotation;
uniform float spaceship_scale;

uniform vec3 enemy_position;
uniform mat4 enemy_rotation;
uniform float enemy_scale;

uniform vec3 mainAsteroid_position;
uniform mat4 mainAsteroid_rotation;
uniform float mainAsteroid_scale;

uniform vec3 scope_position;
uniform mat4 scope_rotation;
uniform float scope_scale;

uniform vec3 camera_position;
uniform mat4 camera_rotation;
uniform float camera_scale;

uniform vec3 cameraT_position;
uniform mat4 cameraT_rotation;
uniform float cameraT_scale;


uniform vec3 claw_angle1;
uniform vec3 claw_angle2;
uniform vec3 claw_angle3;
uniform float claw_open;

uniform int SCENE_MODE;
uniform float bullet_1;
uniform float bullet_2;
uniform vec3  bullet_3_position;
uniform mat4  bullet_3_rotation;
uniform float bullet_3_scale;

uniform float explosion;

uniform vec3 missileL_position;
uniform mat4 missileL_rotation;
uniform float missileL_scale;

uniform vec3 missileR_position;
uniform mat4 missileR_rotation;
uniform float missileR_scale;





//  vec3 enemy_position = vec3(-4,0,5);
//     mat4 enemy_rotation = rotY(0);
//     float enemy_scale = 0.4;

#define DEBUGMODE true

#define AMBIENT_SCENE 0
#define PROTAGONIST_ARRIVE_SCENE 1
#define EXTRACTION_SCENE 2
#define CHANGE_CRYSTAL 3
#define ENEMY_APPEAR_SCENE 4
#define SCOPE_EXPLOSION_SCENE 5
#define ESCAPE_SCENE 6
#define MISSILE_SHOT_SCENE 7
#define SECOND_EXPLOSION_SCENE 8
#define END_SCENE 9

// int SCENE_MODE = AMBIENT_SCENE;

vec3 SUN_POSITION = vec3(1, 0, 4);

struct  Surface {
    float d;
    vec3 color;
    float Ka;
    float Kd;
    float Ks;
};


mat4 trans (vec3 t)
{
    mat4 mat = mat4 (vec4 (1., .0, .0, .0),
                     vec4 (.0, 1., .0, .0),
                     vec4 (.0, .0, 1., .0),
                     vec4 (t.x, t.y, t.z, 1.));
    return mat;
}

mat4 rotX (in float angle)
{
    float rad = radians (angle);
    float c = cos (rad);
    float s = sin (rad);

    mat4 mat = mat4 (vec4 (1.0, 0.0, 0.0, 0.0),
                     vec4 (0.0,   c,   s, 0.0),
                     vec4 (0.0,  -s,   c, 0.0),
                     vec4 (0.0, 0.0, 0.0, 1.0));

    return mat;
}

mat4 rotY (in float angle)
{
    float rad = radians (angle);
    float c = cos (rad);
    float s = sin (rad);

    mat4 mat = mat4 (vec4 (  c, 0.0,  -s, 0.0),
                     vec4 (0.0, 1.0, 0.0, 0.0),
                     vec4 (  s, 0.0,   c, 0.0),
                     vec4 (0.0, 0.0, 0.0, 1.0));

    return mat;
}

mat4 rotZ (in float angle)
{
    float rad = radians (angle);
    float c = cos (rad);
    float s = sin (rad);

    mat4 mat = mat4 (vec4 (  c,   s, 0.0, 0.0),
                     vec4 ( -s,   c, 0.0, 0.0),
                     vec4 (0.0, 0.0, 1.0, 0.0),
                     vec4 (0.0, 0.0, 0.0, 1.0));

    return mat;
}


// CRYSTAL PROPS:
    vec3 crystal_position = vec3(0,3,0);
    mat4 crystal_rotation = rotY(0);
    float crystal_scale = 0.45;

// SPACESHIP PROPS:
    vec3 spaceship_color = vec3(0.3,0.5,1);

// SCOPE PROPS:
  //  mat4 scopeRotation = rotY(0);

// ENEMY PROPS:

// Tarefa

//Operaçoes  de translação

// Operações de escala

vec3 opTransf (vec3 p, mat4 m)
{
    return vec4 (m * vec4 (p, 1.)).xyz;
}

float sphereDist(vec3 p, vec3 ce, float r)
{
    vec3 c = p-ce;
    float rn = r ;
    return (length(c)-rn);
}


float asteroidDist(vec3 p, vec3 center, float r, float seed)
{
    vec3 c = p - center;

    vec3 n = normalize(c);
    float x = n.x;
    float y = n.y;
    float z = n.z;

    float shape =
        0.10 * cos(5.0*x + seed) *
              sin(4.0*y + seed*0.7) +

        0.06 * cos(7.0*z + seed*0.3) *
              sin(5.0*x - seed);

    float detail =
        0.025 * sin(13.0*x + 3.0*y + seed) +
        0.020 * cos(11.0*z - 4.0*x + seed);

    float radius = r * (1.0 + shape + detail);

    return length(c) - radius;
}



float heartDist(vec3 p, vec3 ce, float r)
{

      vec3 c = p-ce;
      float rn = r ;
      c.z-=1.1-c.y*0.1;
      c.x=abs(c.x);
       c.y+=-c.x*sqrt((2.0-c.x)*0.5);
       rn+= 0.2*pow((0.5+0.5*sin(2.0*PI*iTime+c.y*1.1)),4.0);
       return (length(c)-rn);
}

float cylinderDist(vec3 p, vec3 ce,float r)
{
    vec2 c = (p-ce).xz;
    return (length(c)-r);
}

float planeDist(vec3 p, vec3 Normal,float D)
{
    return p.x*Normal.x + p.y*Normal.y + p.z*Normal.z -D;
}

float boxDist( vec3 p, vec3 b )
{
    vec3 d = abs(p) - b;
    return min(max(d.x,max(d.y,d.z)),0.0) + length(max(d,0.0));
}
float boxRoundDist(vec3 p, vec3 s, float r) {
    vec3 d = abs(p) - (s - r);
    return length(max(d, 0.0)) - r
        + min(max(d.x, max(d.y, d.z)), 0.0);
}


float boxFrameDist( vec3 p, vec3 b, float e )
{
       p = abs(p  )-b;
  vec3 q = abs(p+e)-e;

  return min(min(
      length(max(vec3(p.x,q.y,q.z),0.0))+min(max(p.x,max(q.y,q.z)),0.0),
      length(max(vec3(q.x,p.y,q.z),0.0))+min(max(q.x,max(p.y,q.z)),0.0)),
      length(max(vec3(q.x,q.y,p.z),0.0))+min(max(q.x,max(q.y,p.z)),0.0));
}
float ellipsoidDist( in vec3 p, in vec3 r ) // approximated
{
    float k0 = length(p/r);
    float k1 = length(p/(r*r));
    return k0*(k0-1.0)/k1;
}

float torusDist( vec3 p, vec2 t )
{
    return length( vec2(length(p.xz)-t.x,p.y) )-t.y;
}

float cappedTorusDist(in vec3 p, in vec2 sc, in float ra, in float rb)
{
    p.x = abs(p.x);
    float k = (sc.y*p.x>sc.x*p.y) ? dot(p.xy,sc) : length(p.xy);
    return sqrt( dot(p,p) + ra*ra - 2.0*ra*k ) - rb;
}

float hexPrismDist( vec3 p, vec2 h )
{
    vec3 q = abs(p);

    const vec3 k = vec3(-0.8660254, 0.5, 0.57735);
    p = abs(p);
    p.xy -= 2.0*min(dot(k.xy, p.xy), 0.0)*k.xy;
    vec2 d = vec2(
       length(p.xy - vec2(clamp(p.x, -k.z*h.x, k.z*h.x), h.x))*sign(p.y - h.x),
       p.z-h.y );
    return min(max(d.x,d.y),0.0) + length(max(d,0.0));
}



float octogonPrismDist( in vec3 p, in float r, float h )
{
  const vec3 k = vec3(-0.9238795325,   // sqrt(2+sqrt(2))/2
                       0.3826834323,   // sqrt(2-sqrt(2))/2
                       0.4142135623 ); // sqrt(2)-1
  // reflections
  p = abs(p);
  p.xy -= 2.0*min(dot(vec2( k.x,k.y),p.xy),0.0)*vec2( k.x,k.y);
  p.xy -= 2.0*min(dot(vec2(-k.x,k.y),p.xy),0.0)*vec2(-k.x,k.y);
  // polygon side
  p.xy -= vec2(clamp(p.x, -k.z*r, k.z*r), r);
  vec2 d = vec2( length(p.xy)*sign(p.y), p.z-h );
  return min(max(d.x,d.y),0.0) + length(max(d,0.0));
}

float capsuleDist( vec3 p, vec3 a, vec3 b, float r )
{
        vec3 pa = p-a, ba = b-a;
        float h = clamp( dot(pa,ba)/dot(ba,ba), 0.0, 1.0 );
        return length( pa - ba*h ) - r;
}

float roundConeDist( in vec3 p, in float r1, float r2, float h )
{
    vec2 q = vec2( length(p.xz), p.y );

    float b = (r1-r2)/h;
    float a = sqrt(1.0-b*b);
    float k = dot(q,vec2(-b,a));

    if( k < 0.0 ) return length(q) - r1;
    if( k > a*h ) return length(q-vec2(0.0,h)) - r2;

    return dot(q, vec2(a,b) ) - r1;
}

float roundConeDist2(vec3 p, vec3 a, vec3 b, float r1, float r2)
{
    // sampling independent computations (only depend on shape)
    vec3  ba = b - a;
    float l2 = dot(ba,ba);
    float rr = r1 - r2;
    float a2 = l2 - rr*rr;
    float il2 = 1.0/l2;

    // sampling dependant computations
    vec3 pa = p - a;
    float y = dot(pa,ba);
    float z = y - l2;
    float x2 = dot2( pa*l2 - ba*y );
    float y2 = y*y*l2;
    float z2 = z*z*l2;

    // single square root!
    float k = sign(rr)*rr*rr*x2;
    if( sign(z)*a2*z2 > k ) return  sqrt(x2 + z2)        *il2 - r2;
    if( sign(y)*a2*y2 < k ) return  sqrt(x2 + y2)        *il2 - r1;
                            return (sqrt(x2*a2*il2)+y*rr)*il2 - r1;
}

float triPrismDist( vec3 p, vec2 h )
{
    const float k = sqrt(3.0);
    h.x *= 0.5*k;
    p.xy /= h.x;
    p.x = abs(p.x) - 1.0;
    p.y = p.y + 1.0/k;
    if( p.x+k*p.y>0.0 ) p.xy=vec2(p.x-k*p.y,-k*p.x-p.y)/2.0;
    p.x -= clamp( p.x, -2.0, 0.0 );
    float d1 = length(p.xy)*sign(-p.y)*h.x;
    float d2 = abs(p.z)-h.y;
    return length(max(vec2(d1,d2),0.0)) + min(max(d1,d2), 0.);
}

// vertical
float cylinderVerticalDist( vec3 p, vec2 h )
{
    vec2 d = abs(vec2(length(p.xz),p.y)) - h;
    return min(max(d.x,d.y),0.0) + length(max(d,0.0));
}

// arbitrary orientation
float cylinderDist(vec3 p, vec3 a, vec3 b, float r)
{
    vec3 pa = p - a;
    vec3 ba = b - a;
    float baba = dot(ba,ba);
    float paba = dot(pa,ba);

    float x = length(pa*baba-ba*paba) - r*baba;
    float y = abs(paba-baba*0.5)-baba*0.5;
    float x2 = x*x;
    float y2 = y*y*baba;
    float d = (max(x,y)<0.0)?-min(x2,y2):(((x>0.0)?x2:0.0)+((y>0.0)?y2:0.0));
    return sign(d)*sqrt(abs(d))/baba;
}

// vertical
float coneVerticalDist( in vec3 p, in vec2 c, float h )
{
    vec2 q = h*vec2(c.x,-c.y)/c.y;
    vec2 w = vec2( length(p.xz), p.y );

        vec2 a = w - q*clamp( dot(w,q)/dot(q,q), 0.0, 1.0 );
    vec2 b = w - q*vec2( clamp( w.x/q.x, 0.0, 1.0 ), 1.0 );
    float k = sign( q.y );
    float d = min(dot( a, a ),dot(b, b));
    float s = max( k*(w.x*q.y-w.y*q.x),k*(w.y-q.y)  );
        return sqrt(d)*sign(s);
}

float cappedConeDist( in vec3 p, in float h, in float r1, in float r2 )
{
    vec2 q = vec2( length(p.xz), p.y );

    vec2 k1 = vec2(r2,h);
    vec2 k2 = vec2(r2-r1,2.0*h);
    vec2 ca = vec2(q.x-min(q.x,(q.y < 0.0)?r1:r2), abs(q.y)-h);
    vec2 cb = q - k1 + k2*clamp( dot(k1-q,k2)/dot2(k2), 0.0, 1.0 );
    float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
    return s*sqrt( min(dot2(ca),dot2(cb)) );
}

float cappedConeDist_a(vec3 p, vec3 a, vec3 b, float ra, float rb)
{
    float rba  = rb-ra;
    float baba = dot(b-a,b-a);
    float papa = dot(p-a,p-a);
    float paba = dot(p-a,b-a)/baba;

    float x = sqrt( papa - paba*paba*baba );

    float cax = max(0.0,x-((paba<0.5)?ra:rb));
    float cay = abs(paba-0.5)-0.5;

    float k = rba*rba + baba;
    float f = clamp( (rba*(x-ra)+paba*baba)/k, 0.0, 1.0 );

    float cbx = x-ra - f*rba;
    float cby = paba - f;

    float s = (cbx < 0.0 && cay < 0.0) ? -1.0 : 1.0;

    return s*sqrt( min(cax*cax + cay*cay*baba,
                       cbx*cbx + cby*cby*baba) );
}

// c is the sin/cos of the desired cone angle
float solidAngleDist(vec3 pos, vec2 c, float ra)
{
    vec2 p = vec2( length(pos.xz), pos.y );
    float l = length(p) - ra;
        float m = length(p - c*clamp(dot(p,c),0.0,ra) );
    return max(l,m*sign(c.y*p.x-c.x*p.y));
}

float octahedronDist(vec3 p, float s)
{
    p = abs(p);
    float m = p.x + p.y + p.z - s;

    // exact distance
    #if 0
    vec3 o = min(3.0*p - m, 0.0);
    o = max(6.0*p - m*2.0 - o*3.0 + (o.x+o.y+o.z), 0.0);
    return length(p - s*o/(o.x+o.y+o.z));
    #endif

    // exact distance
    #if 1
        vec3 q;
         if( 3.0*p.x < m ) q = p.xyz;
    else if( 3.0*p.y < m ) q = p.yzx;
    else if( 3.0*p.z < m ) q = p.zxy;
    else return m*0.57735027;
    float k = clamp(0.5*(q.z-q.y+s),0.0,s);
    return length(vec3(q.x,q.y-s+k,q.z-k));
    #endif

    // bound, not exact
    #if 0
        return m*0.57735027;
    #endif
}


float pyramidDist( in vec3 p, in float h )
{
    float m2 = h*h + 0.25;

    // symmetry
    p.xz = abs(p.xz);
    p.xz = (p.z>p.x) ? p.zx : p.xz;
    p.xz -= 0.5;

    // project into face plane (2D)
    vec3 q = vec3( p.z, h*p.y - 0.5*p.x, h*p.x + 0.5*p.y);

    float s = max(-q.x,0.0);
    float t = clamp( (q.y-0.5*p.z)/(m2+0.25), 0.0, 1.0 );

    float a = m2*(q.x+s)*(q.x+s) + q.y*q.y;
        float b = m2*(q.x+0.5*t)*(q.x+0.5*t) + (q.y-m2*t)*(q.y-m2*t);

    float d2 = min(q.y,-q.x*m2-q.y*0.5) > 0.0 ? 0.0 : min(a,b);

    // recover 3D and scale, and add sign
    return sqrt( (d2+q.z*q.z)/m2 ) * sign(max(q.z,-p.y));;
}

// la,lb=semi axis, h=height, ra=corner
float rhombusDist(vec3 p, float la, float lb, float h, float ra)
{
    p = abs(p);
    vec2 b = vec2(la,lb);
    float f = clamp( (ndot(b,b-2.0*p.xz))/dot(b,b), -1.0, 1.0 );
        vec2 q = vec2(length(p.xz-0.5*b*vec2(1.0-f,1.0+f))*sign(p.x*b.y+p.z*b.x-b.x*b.y)-ra, p.y-h);
    return min(max(q.x,q.y),0.0) + length(max(q,0.0));
}

float horseshoeDist( in vec3 p, in vec2 c, in float r, in float le, vec2 w )
{
    p.x = abs(p.x);
    float l = length(p.xy);
    p.xy = mat2(-c.x, c.y,
              c.y, c.x)*p.xy;
    p.xy = vec2((p.y>0.0 || p.x>0.0)?p.x:l*sign(-c.x),
                (p.x>0.0)?p.y:l );
    p.xy = vec2(p.x,abs(p.y-r))-vec2(le,0.0);

    vec2 q = vec2(length(max(p.xy,0.0)) + min(0.0,max(p.x,p.y)),p.z);
    vec2 d = abs(q) - w;
    return min(max(d.x,d.y),0.0) + length(max(d,0.0));
}

Surface unionS(Surface s1,Surface s2)
{
    if(s1.d<=s2.d)
        return s1;
    else
        return s2;
}

Surface intersectionS(Surface s1,Surface s2)
{
    if(s1.d<=s2.d)
        return s2;
    else
        return s1;
}

Surface subtractionS(Surface s1,Surface s2)
{
    Surface Ret;
    if(s1.d<=(-s2.d))
    {
        Ret.color=s2.color;
        Ret.Ka=s2.Ka;
        Ret.Kd=s2.Kd;
        Ret.Ks=s2.Ks;
        Ret.d=-s2.d;
        return Ret;
    }
    else
        return s1;
}

Surface smoothUnionS(Surface s1, Surface s2, float k) {
    float h = clamp(0.5 + 0.5 * (s2.d - s1.d) / k, 0.0, 1.0);

    Surface result;
    result.d = mix(s2.d, s1.d, h) - k * h * (1.0 - h);

    result.color = mix(s2.color, s1.color, h);
    result.Ka = mix(s2.Ka, s1.Ka, h);
    result.Kd = mix(s2.Kd, s1.Kd, h);
    result.Ks = mix(s2.Ks, s1.Ks, h);

    return result;
}

Surface smoothSubtractionS(Surface a, Surface b, float k) {
    float h = clamp(0.5 - 0.5 * (b.d + a.d) / k, 0.0, 1.0);
    Surface result;
    result.d = mix(a.d, -b.d, h) + k * h * (1.0 - h);

    result.color = mix(b.color, a.color, h);
    result.Ka = mix(b.Ka, a.Ka, h);
    result.Kd = mix(b.Kd, a.Kd, h);
    result.Ks = mix(b.Ks, a.Ks, h);

    return result;
}
Surface csgObject(vec3 p)
{
    float t =iTime;
    mat4 m = rotX (30. * t) * rotY (40. * t) * rotZ (50. * t)*trans(vec3( -1.2,-0.6, -2.0)) ;
    p = opTransf(p,m);
    Surface R;
    R.d = boxRoundDist((p), vec3(0.5),0.1);
    R.color = vec3(0.1,0.2,0.7); R.Ka=0.2; R.Kd=0.4;R.Ks=0.4;
    Surface S;
    S.d = sphereDist(p,vec3(0.0),0.6);
    S.color = vec3(0.1,0.2,0.7); S.Ka=0.2; S.Kd=0.4;S.Ks=0.4;
    R = subtractionS(R,S);
    return R;
}
vec3 planetTexture(vec2 n)
{
    float u = n.x;
    float v = n.y;
    float factor  = 5;
    float fx = 2;

    float x = v*PI*2;
    float dist = length(vec2(u-0.7,v-0.7));
    float tempest = dist< 0.05? sin(dist*PI*100)*0.5+0.5:0 ;

    float w = clamp((sin(x*8+cos(PI*8*u)*1)+sin(x*4)+sin(x*2)+sin(x))*0.4+0.4,0,1)*0.8+0.2;
    float b = 1-v*0.5;
    float r =tempest*0.2*0+1-n.y; 
    float g = 0.3;

    vec3 color = vec3(r,g,b)*w;

    return color;
}
vec2 toPlanetUV(in vec3 p){
    float u = atan(p.z, p.x) / (2.0 * PI) + 0.5;
    float v = asin(clamp(p.y, -1.0, 1.0)) / PI + 0.5;

    return vec2(u, v);
}

Surface crystal(vec3 p, vec3 crystalPosition, vec3 color, float s, mat4 t)
{
    vec3 q = (p-crystalPosition)/s;
    q = opTransf(q, inverse(t));
    Surface mainCrystal = Surface(pyramidDist(q, 2), color, 1,1,1);
    mainCrystal = subtractionS(mainCrystal, Surface(boxDist(q-vec3(0,2,0),vec3(1,1,1)), color, 1,1,1));
    mainCrystal = unionS(mainCrystal,  Surface(pyramidDist((q-vec3(0,1,0))/0.5, 0.5)*0.5, color, 1,1,1) );
    mainCrystal = unionS(mainCrystal, Surface(boxDist(q-vec3(0,-1,0), vec3(0.5,1,0.5)), color, 1,1,1));
    mainCrystal.d *= s;
    return mainCrystal;
}

Surface crystalRock(vec3 p, vec3 position, vec3 color, float s, mat4 t)
{
    Surface CRYSTAL_BOUNDING_SPHERE = Surface( sphereDist(p, position, 1.8*s), -vec3(0,0,1),1,1,1 );
    if(CRYSTAL_BOUNDING_SPHERE.d > BOUND_MARGIN ){
        return CRYSTAL_BOUNDING_SPHERE;
    }



    position += vec3(0, 0.55, 0)*s;

    p = (p-position)/s;
    p = opTransf(p, inverse(t));

    Surface centralCrystal = crystal(
        p, vec3(0), color, 1.0*s, rotX(0)
    );

    Surface leftCrystal = crystal(
        p, vec3(-0.95,-0.65,0)*s,
        color, s*0.65, rotZ(20)
    );

    Surface rightCrystal = crystal(
        p, vec3(0.85,-0.65,0)*s,
        color, s*0.65, rotZ(-20)
    );

    Surface frontCrystal = crystal(
        p, vec3(0,-0.65,0.85)*s,
        color, s*0.6, rotX(15)
    );

    Surface backCrystal = crystal(
        p, vec3(0,-0.65,-0.95)*s,
        color, s*0.6, rotZ(15) * rotX(-20)
    );

    centralCrystal = unionS(centralCrystal, leftCrystal);
    centralCrystal = unionS(centralCrystal, rightCrystal);
    centralCrystal = unionS(centralCrystal, frontCrystal);
    centralCrystal = unionS(centralCrystal, backCrystal);

    centralCrystal.d *= s;
    return centralCrystal;
}



Surface Missile(vec3 p, vec3 missilePosition, float radius, float s, mat4 t)
{
    // Local coordinates
    vec3 q = (p - missilePosition) / s;

    // Apply inverse transformation
    q = opTransf(q, inverse(t));
    q = opTransf(q, rotX(90));


    float bound = cylinderVerticalDist(q, vec2(radius*1.5,2))*s;

    if(bound > BOUND_MARGIN) return Surface(bound, vec3(0), 0.0, 0.0, 0.0);

    // Warhead
    Surface warhead = Surface(
        roundConeDist2(q - vec3(0,1.2,0),vec3(0,0.4,0),vec3(0,0,0), radius*0.82,radius) * s,
        vec3(0.9,0,0), 0.1,1,1
    );

    // Main body
    Surface missileBody = Surface(
        cylinderVerticalDist(q, vec2(radius,1.2)) * s,
        vec3(0.65), 0.1,1,1
    );

    // Rear section
    Surface missileDown = Surface(
        cylinderVerticalDist(
            q + vec3(0,1.2,0),
            vec2(radius+0.015,0.2)
        ) * s,
        vec3(0.15), 0.1,1,1
    );

    // Turbine
    Surface turbine = Surface(
        roundConeDist2(
            q + vec3(0,1.8,0),
            vec3(0,0.4,0),
            vec3(0,0,0),
            radius*0.6,
            radius
        ) * s,
        vec3(0.2), 0.1,1,1
    );

    Surface turbineCut = Surface(
        cylinderVerticalDist(
            q + vec3(0,2,0),
            vec2(radius*1.2,0.2)
        ) * s,
        vec3(0.2), 0.1,1,1
    );

    turbine = subtractionS(turbine, turbineCut);

    Surface missile = unionS(missileBody, warhead);
    missile = unionS(missile, missileDown);
    missile = unionS(missile, turbine);

    return missile;
}
Surface Gun(vec3 p, vec3 position, float s)
{
    p = (p - position) / s;
    
    // Barrel
    Surface barrel = Surface(
        cylinderVerticalDist(opTransf(p-vec3(0,0,-0.8), rotX(90)),vec2(0.16, 0.9)),
        vec3(0.18), 0.2, 0.8, 2.0);

    Surface body = Surface(
        roundConeDist2(p-vec3(0,0,0.2),vec3(0.0,0.0,0.0),vec3(00,0.0,1),0.2,0.4),
        vec3(0.93,0.0,0.19), 0.2, 0.8, 1.0
    );

    Surface shooter = Surface(
        cylinderVerticalDist(opTransf(p-vec3(0,0,-1.7), rotX(90)), vec2(0.21,0.12)),vec3(0.08), 0.2, 0.5, 5.0);

    Surface gun = unionS(unionS(body, barrel), shooter);

  //  gun = unionS(gun, Surface(bound, vec3(0), 0.0, 0.0, 0.0) );
    gun.d *= s;
    return gun;
}
Surface Bullet(vec3 p, vec3 position, float scale, mat4 t){
    p = opTransf(p - position, inverse(t)) / scale;
    return Surface(roundConeDist2(
            p, vec3(0,0,.0),
            vec3(0,0.0,1),
            0.05  ,0.01
        )*scale,
        vec3(1,0,0), 1, 0.0, 2.0
    );
}

Surface Enemy(vec3 p, vec3 position, mat4 t, float scale){
    // RED: vec3(0.93,0.0,0.19)
    p = opTransf(p - position, inverse(t)) / scale + position;
    Surface hull = Surface( cylinderVerticalDist( opTransf(p-position-vec3(0,0.4,-0.8),rotX(90))  , vec2(1.2,1.6)), vec3(0.2), 0.2, 0.8, 1);    

    Surface detail = Surface(  torusDist(p-position-vec3(0,0,-3), vec2(1.8,0.4)), vec3(0.2),0.5,0.5,100);

    Surface truncator = Surface( sphereDist(p,position+vec3(0,0.6,-5.0), 1.75), vec3(0.2), 0.5,0.5,0  );


    Surface visor = Surface(  sphereDist(p,position+vec3(0,0,-2.75), 1.5), vec3(0,0,1), 0.2,1,5  );
    Surface base = subtractionS(Surface(cylinderVerticalDist(p-position-vec3(0,-0.3,-3), vec2(1.6,0.2)), vec3(0.93, 0,0.19), 0.2,1,1 ), detail);
    base.color = vec3(0.93, 0,0.19);
    visor = subtractionS(visor,  Surface(boxDist(p-position-vec3(0,-1.2,-3), vec3(2,1,2)), vec3(0), 1,1,1 )  );
    detail.Ks = 1;
    detail = subtractionS(detail, truncator        );
    visor = unionS(visor, base);
    Surface cabin = subtractionS(subtractionS(Surface(sphereDist(p,position+vec3(0,0,-2.75), 1.7), vec3(0.15), 0.2, 0.8, 1  ),  Surface(boxDist(p-position-vec3(0,-1.2,-3), vec3(2,1,2)), vec3(0.15), 0.2, 0.8, 1)), Surface(boxDist(p-position-vec3(0,0,-4.5), vec3(2,2,2)), vec3(0.15), 0.2, 0.8, 1));
    //visor =  unionS(visor, cabin);

    hull = smoothUnionS(hull, cabin, 0.2);
    hull =  smoothUnionS(hull, detail, 0.5);

    Surface turbineBack = Surface(   cylinderVerticalDist(  opTransf(p-position  -vec3(0,0.4,1),rotX(90)) , vec2(0.9,1)), vec3(0.2), 0.2, 0.5, 0.9 );
    Surface turbineFireBack = Surface(   cylinderVerticalDist(  opTransf(p-position  -vec3(0,0.4,2),rotX(90)) , vec2(0.5,0.5)), vec3(1,0.31,0.09), 1, 0, 10 );
    Surface turbineBackDetail = Surface(   cylinderVerticalDist(  opTransf(p-position-vec3(0,0.4,1),rotX(90)) , vec2(1.1,0.65)),vec3(0.93,0.0,0.19), 0.2, 0.5, 0.9 );
    
    Surface turbineLeft = Surface(   cylinderVerticalDist(  opTransf(p-position  -vec3(2,-1.5,1.5),rotX(90)) , vec2(0.4,1)), vec3(0.2), 0.2, 0.5, 0.9 );
    Surface turbineFireLeft = Surface(   cylinderVerticalDist(  opTransf(p-position  -vec3(2,-1.5,2.5),rotX(90)) , vec2(0.2,0.5)), vec3(1,0.31,0.09), 1, 0, 10 );
    Surface turbineLeftDetail = Surface(   cylinderVerticalDist(  opTransf(p-position-vec3(2,-1.5,1.5),rotX(90)) , vec2(0.5,0.65)),vec3(0.93,0.0,0.19), 0.2, 0.5, 0.9 );

    Surface turbineRight = Surface(   cylinderVerticalDist(  opTransf(p-position  -vec3(-2,-1.5,1.5),rotX(90)) , vec2(0.4,1)), vec3(0.2), 0.2, 0.5, 0.9 );
    Surface turbineFireRight = Surface(   cylinderVerticalDist(  opTransf(p-position  -vec3(-2,-1.5,2.5),rotX(90)) , vec2(0.2,0.5)), vec3(1,0.31,0.09), 1, 0, 10 );
    Surface turbineRightDetail = Surface(   cylinderVerticalDist(  opTransf(p-position-vec3(-2,-1.5,1.5),rotX(90)) , vec2(0.5,0.65)),vec3(0.93,0.0,0.19), 0.2, 0.5, 0.9 );

    Surface rightConnection = Surface(  roundConeDist2(p-position-vec3(2,-1.5,0.5), vec3(0.0), vec3(-2,2.2,-1), 0.4,0.4 ), vec3(0.2), 0.2, 0.5, 1  );
    Surface leftConnection = Surface(  roundConeDist2(p-position-vec3(-2,-1.5,0.5), vec3(0.0), vec3(2,2.2,-1), 0.4,0.4 ), vec3(0.2), 0.2, 0.5, 1  );


    turbineLeft = unionS(turbineLeft, leftConnection);
    turbineRight = unionS(turbineRight, rightConnection);

    hull = smoothUnionS(leftConnection, hull, 0.3);
    hull = smoothUnionS(rightConnection, hull, 0.3);
    
    turbineLeft = subtractionS(unionS(turbineLeftDetail, turbineLeft ), turbineFireLeft);
    turbineRight = subtractionS(unionS(turbineRightDetail,turbineRight), turbineFireRight);
    turbineBack = subtractionS(unionS(turbineBackDetail, turbineBack), turbineFireBack);


    hull = unionS(hull, turbineLeft);
    hull = unionS(hull, turbineRight);

    hull = unionS(hull,turbineBack);

    Surface gunLeft = Gun(p, position + vec3(-1.6,-0.8,-2.7), 0.6);
    Surface gunRight = Gun(p, position + vec3(1.6,-0.8,-2.7), 0.6);

    Surface bulletL1 = Bullet(p, position + vec3(-1.6,-0.8,-2.7) - vec3(0,0,1)*bullet_1 ,1,rotX(0));
    Surface bulletR1 = Bullet(p, position + vec3(1.6,-0.8,-2.7) - vec3(0,0,1)*bullet_1 ,1,rotX(0));



    Surface gunLeftConnection = Surface(
        boxDist(p-position-vec3(-1.6,-0.6,-2), vec3(0.1,0.3,0.1)),
        vec3(0.2), 0.2, 0.5, 1.0
    );

    Surface gunRightConnection = Surface(
        boxDist(p-position-vec3(1.6,-0.6,-2), vec3(0.1,0.3,0.1)),
        vec3(0.2), 0.2, 0.5, 1.0
    );

    hull = smoothUnionS(hull, gunLeftConnection, 0.02);
    hull = smoothUnionS(hull, gunRightConnection, 0.02);

    hull = unionS(hull, gunLeft);
    hull = unionS(hull, gunRight);

    hull = unionS(hull, bulletL1);
    hull = unionS(hull, bulletR1);

    hull = unionS(hull, visor);
    hull.d *= scale;
    return hull;
}



Surface getScope(vec3 p, vec3 position, mat4 t, mat4 scopeRot){
    p = opTransf(p, inverse(t));
   

    Surface haste = Surface( cylinderVerticalDist( p-position-vec3(0,1,0),vec2(0.08,1.1)), vec3(0.2), 0.2,0.5,1);
    Surface support = Surface( sphereDist( p,position+vec3(0,2,0),0.12), spaceship_color, 0.2,0.5,1);
  
    vec3 q = opTransf(p-position-vec3(0,2,0), scopeRot  )+position+vec3(0,2,0);

    Surface mainTube = Surface(cylinderVerticalDist(opTransf(q-position -vec3(0,2.2,-0.4),rotX(90)), vec2(0.2,1)), vec3(0.2), 0.2, 0.5, 0.9 );

    Surface tubeDetail = Surface( cylinderVerticalDist(  opTransf(q-position-vec3(0,2.2,-1.3),rotX(90)) , vec2(0.22,0.15)),spaceship_color, 0.2, 0.5, 0.9 );
    Surface tubeDetail2 = Surface(   cylinderVerticalDist(  opTransf(q-position-vec3(0,2.2,0.7),rotX(90)) , vec2(0.22,0.15)),spaceship_color, 0.2, 0.5, 0.9 );
    Surface view = Surface( sphereDist( q,position+vec3(0,2.2,-1.4),0.2), vec3(0,0,0.1), 0.0,0.25,2);

    mainTube = unionS(mainTube, unionS(tubeDetail, tubeDetail2));
    mainTube = unionS(mainTube, view);

    haste = unionS(haste, support);
    return unionS(mainTube, haste);
}


Surface miningClaw(vec3 p, vec3 position, float s, mat4 t, mat4 angle1, mat4 angle2, mat4 angle3, float openness){
    p = opTransf(p-position, inverse(t))  / s+position;

    Surface claw = Surface(MAX_DIST+1, vec3(0,0,0),0,0,0);
    Surface mainAngular = Surface(sphereDist(p, position, 1), spaceship_color, 0.2, 0.5, 0.3 );

    vec3 PIVOT_1 = opTransf(p-position, angle1);
    Surface arm1 = Surface( boxDist( PIVOT_1-vec3(0,-2.5,0), vec3(0.5,2.5,0.3)              ), vec3(0.4), 0.2, 0.5, 0.3);

    Surface armJoint = Surface( cylinderVerticalDist(  opTransf(PIVOT_1-vec3(0,-5,0), rotX(90))  , vec2(0.5,0.5)), spaceship_color, 0.3, 0.5, 0.7 );
    Surface armJointDetail = Surface( cylinderVerticalDist(  opTransf(PIVOT_1-vec3(0,-5,0), rotX(90))  , vec2(0.6,0.3)), vec3(0.4), 0.3, 0.5, 0.7 );
    armJoint = unionS(armJoint,armJointDetail);


    vec3 PIVOT_2 = opTransf(  PIVOT_1-vec3(0,-5,0), angle2);
    Surface arm2 = Surface( boxDist( PIVOT_2-vec3(0,-3,0), vec3(0.5,3,0.3)), vec3(0.4), 0.2, 0.5, 0.3);

    Surface clawJoint = Surface(sphereDist(  PIVOT_2,vec3(0,-6,0),0.8), spaceship_color, 0.3, 0.5, 0.7 );
//    Surface clawJoint = Surface(cylinderVerticalDist(  opTransf(PIVOT_2-vec3(0,-6,0), rotX(90)) , vec2(0.5,0.5)), spaceship_color, 0.3, 0.5, 0.7 );

    vec3 PIVOT_3 = opTransf(  PIVOT_2-vec3(0,-6,0), angle3);

    float openAngle = openness*60;
    float limitAngle = 30;


    vec3 clawU_PIV = opTransf(PIVOT_3, rotZ(-openAngle-limitAngle));

    Surface upperClaw = Surface( boxDist( clawU_PIV-vec3(0,-1,0)  , vec3(0.5,1,0.3)), spaceship_color, 0.3, 0.5, 0.7);
    Surface upperClawDetail = Surface( cylinderVerticalDist(  opTransf(clawU_PIV+vec3(0,2,0), rotX(90)) , vec2(0.6,0.35)), spaceship_color-vec3(0.1,0.1,0.1), 0.3, 0.5, 0.7);

    upperClawDetail = unionS(upperClawDetail, Surface( cylinderVerticalDist(  opTransf(clawU_PIV+vec3(0,2,0), rotX(90)) , vec2(0.5,0.5)), spaceship_color-vec3(0.1,0.1,0.1), 0.3, 0.5, 0.7));
    Surface upperClawFinger = Surface( boxDist( opTransf(clawU_PIV+vec3(0,2,0), rotZ(50))   -vec3(0,-0.8,0), vec3(0.4,1.0,0.3)), spaceship_color, 0.3, 0.5, 0.7);


    upperClaw = unionS(upperClaw, upperClawDetail);
    upperClaw = unionS(upperClaw, upperClawFinger);

    vec3 clawD_PIV = opTransf(PIVOT_3, rotZ(openAngle+limitAngle));
    Surface downClaw = Surface( boxDist( clawD_PIV-vec3(0,-1,0)  , vec3(0.5,1,0.3)), spaceship_color, 0.3, 0.5, 0.7);
    Surface downClawDetail = Surface( cylinderVerticalDist(  opTransf(clawD_PIV+vec3(0,2,0), rotX(90)) , vec2(0.6,0.35)), spaceship_color-vec3(0.1,0.1,0.1), 0.3, 0.5, 0.7);

    downClawDetail = unionS(downClawDetail, Surface( cylinderVerticalDist(  opTransf(clawD_PIV+vec3(0,2,0), rotX(90)) , vec2(0.5,0.5)), spaceship_color-vec3(0.1,0.1,0.1), 0.3, 0.5, 0.7));
    Surface downClawFinger = Surface( boxDist( opTransf(clawD_PIV+vec3(0,2,0), rotZ(-50))   -vec3(0,-0.8,0), vec3(0.4,1.0,0.3)), spaceship_color, 0.3, 0.5, 0.7);
    downClaw = unionS(downClaw, downClawDetail);
    downClaw = unionS(downClaw, downClawFinger);

    claw = unionS(claw, mainAngular);
    claw = unionS(claw, arm1);
    claw = unionS(claw, armJoint);
    claw = unionS(claw, arm2);
    claw = unionS(claw, clawJoint);
    claw = unionS(claw, upperClaw);
    claw = unionS(claw, downClaw);


    if(SCENE_MODE >= CHANGE_CRYSTAL){
        Surface cryst = crystalRock(
            PIVOT_3,                
            vec3(0, -2.4, 1),        
            vec3(0.16,0.48,0.84),
            crystal_scale*2.2,           
            rotX(90)                  
        );
        claw = unionS(claw, cryst);
    }



    claw.d *= s;
    return claw;
}

Surface Spaceship(vec3 p, vec3 position, mat4 t, mat4 scopeRotation, float s){
    position = position + scope_position;

    p = opTransf(p-position, inverse(t))  / s+position;
    Surface hull = Surface(
        boxDist(p-position, vec3(1.5,1.5,3)),
        vec3(0.2),
        0.1, 1,0.6
    );
    hull = unionS(hull, Surface(
        boxDist(p-position-vec3(0,0.2,0), vec3(1.2,1.4,2.7)),
        spaceship_color,
        0.1, 1,0.6
    ));

    Surface visor = Surface(
        pyramidDist(   opTransf((p-position +vec3(0,0,3))/3, rotX(90)), 2.5)*3,
        spaceship_color,
        0.2,0.5,0.9
    );

     Surface glass = Surface(
        pyramidDist(   opTransf((p-position +vec3(0,-0.4,4))/2, rotX(90)), 2.5)*2,
        vec3(0,0.8,1),
        0.2,0.5,5
    );

    glass = subtractionS(glass, Surface(boxDist(p-position+vec3(0,0,11), vec3(1,1,3)), vec3(0,0.8,1), 0.2,0.5,5));
    

    Surface trunc = Surface(boxDist(p-position+vec3(0,0,12), vec3(1,1,3)), spaceship_color, 0.2,0.5,0.9);
  
    Surface turbineBack = Surface(   cylinderVerticalDist(  opTransf(p-position  -vec3(0,0,3),rotX(90)) , vec2(1.2,1.2)), vec3(0.2), 0.2, 0.5, 0.9 );
    Surface turbineFireBack = Surface(   cylinderVerticalDist(  opTransf(p-position  -vec3(0,0,4),rotX(90)) , vec2(0.8,0.7)), vec3(1,0.31,0.09), 1, 0, 10 );
    Surface turbineBackDetail = Surface(   cylinderVerticalDist(  opTransf(p-position-vec3(0,0,3),rotX(90)) , vec2(1.4,0.75)),spaceship_color, 0.2, 0.5, 0.9 );

    turbineBack = subtractionS(unionS(turbineBackDetail, turbineBack), turbineFireBack);

    hull = unionS(hull, turbineBack);



    Surface turbineLeftSpear = Surface(   roundConeDist2( p-position  -vec3(6,1,0), vec3(0,0,0), vec3(0,0,-3), 0.3,0.2), spaceship_color, 0.2, 0.5, 0.9 );
    Surface turbineLeft = Surface(   cylinderVerticalDist(  opTransf(p-position  -vec3(6,1,0),rotX(90)) , vec2(1,1.4)), vec3(0.2), 0.2, 0.5, 0.9 );

    Surface turbineFireLeft = Surface(   cylinderVerticalDist(  opTransf(p-position  -vec3(6,1,1),rotX(90)) , vec2(0.7,0.7)), vec3(1,0.31,0.09), 1, 0, 10 );
    Surface turbineLeftDetail = Surface(   cylinderVerticalDist(  opTransf(p-position-vec3(6,1,0),rotX(90)) , vec2(1.2,0.95)), vec3(0.2), 0.2, 0.5, 0.9 );

    Surface wingLeft_frust = Surface(
        pyramidDist(   opTransf((p-position +vec3(-1.65,0,0))/2, rotZ(75)), 4)*2,
        vec3(0.2),
        0.2,0.5,0.9
    );
    wingLeft_frust = unionS(wingLeft_frust, Surface(boxDist(p-position+vec3(-1.6,0,0), vec3(0.3,1.1,1.1)), spaceship_color, 0.2, 0.5,0.9)  );
    Surface wingLeft_trunc = Surface(boxDist(    opTransf(p-position+vec3(-8,-1,0),rotZ(-15)), vec3(2,1,1)), vec3(0.2), 0.2,0.5,0.9);
    Surface leftWing = subtractionS(wingLeft_frust, wingLeft_trunc);
    turbineLeft = unionS(leftWing, turbineLeft);
    turbineLeft = unionS(turbineLeft, turbineLeftDetail);
    turbineLeft = subtractionS(turbineLeft, turbineFireLeft);

    turbineLeft = unionS(turbineLeft, turbineLeftSpear);

    // RIGHT
    Surface turbineRightSpear = Surface(   roundConeDist2( p-position +vec3(6,-1,0), vec3(0,0,0), vec3(0,0,-3), 0.3,0.2), spaceship_color, 0.2, 0.5, 0.9 );
    Surface turbineRight = Surface(cylinderVerticalDist(opTransf(p-position + vec3(6,-1,0),rotX(90)) , vec2(1,1.4)), vec3(0.2), 0.2, 0.5, 0.9 );
    Surface turbineFireRight = Surface( cylinderVerticalDist( opTransf(p-position +vec3(6,-1,-1),rotX(90)) , vec2(0.7,0.7)), vec3(1,0.31,0.09), 1, 0, 10 );
    Surface turbineRightDetail = Surface( cylinderVerticalDist(opTransf(p-position+vec3(6,-1,0),rotX(90)) , vec2(1.2,0.95)), vec3(0.2), 0.2, 0.5, 0.9 );

    Surface wingRight_frust = Surface(
        pyramidDist(   opTransf((p-position +vec3(1.65,0,0))/2, rotZ(-75)), 4)*2,
        vec3(0.2),
        0.2,0.5,0.9
    );
    wingRight_frust = unionS(wingRight_frust, Surface(boxDist(p-position+vec3(1.6,0,0)  , vec3(0.3,1.1,1.1)), spaceship_color, 0.2, 0.5,0.9)  );
    Surface wingRight_trunc = Surface(boxDist(   opTransf(p-position+vec3(8,-1,0),rotZ(15)) , vec3(2,1,1)), vec3(0.2), 0.2,0.5,0.9);
    Surface RightWing = subtractionS(wingRight_frust, wingRight_trunc);
    turbineRight = unionS(RightWing, turbineRight);
    turbineRight = unionS(turbineRight, turbineRightDetail);
    turbineRight = subtractionS(turbineRight, turbineFireRight);

    turbineRight = unionS(turbineRight, turbineRightSpear);

    visor = subtractionS(visor,trunc);
    visor = unionS(visor, glass);
    hull = unionS(turbineLeft, hull);
    hull = unionS(turbineRight, hull);


    if(SCENE_MODE <  ESCAPE_SCENE){
        Surface scope = getScope(p, position, rotX(0), scopeRotation);
        if(SCENE_MODE == SCOPE_EXPLOSION_SCENE){
            Surface explosionB = Surface(sphereDist(p,position+vec3(0,2,0), explosion*1), vec3(1,0.5,0),1,0,1);
            hull = unionS(hull, explosionB);
        }
        hull = unionS(hull, scope);
    }

    Surface result = unionS(visor, hull);


    vec3 claw_position = vec3(0,1,6);
    mat4 claw_rotation =  rotY(0);
    float claw_scale =  0.65;

    mat4 claw_angle1w = rotY( claw_angle1.y  )*rotX(claw_angle1.x);
    mat4 claw_angle2w = rotZ(claw_angle2.z);
    mat4 claw_angle3w = rotX(claw_angle3.x)*rotY(claw_angle3.y);
    // float claw_open = 0.2;
    Surface claw = miningClaw(p, position-vec3(0,1.5,0),claw_scale,claw_rotation,claw_angle1w, claw_angle2w ,claw_angle3w , claw_open);


    result = unionS(result, claw);
    result.d *= s;

    return result;
}


Surface simpleAsteroid(vec3 p, vec3 position, float r, mat4 t, vec3 rockColor) {
    Surface ASTEROID_BOUNDING_SPHERE = Surface(sphereDist(p,position,1.2*r), vec3(0),0,0,0);
    
    if(ASTEROID_BOUNDING_SPHERE.d > BOUND_MARGIN){
        return ASTEROID_BOUNDING_SPHERE;
    }
    vec3 q = opTransf(p - position, inverse(t));


    Surface body = Surface(
        ellipsoidDist(q, r * vec3(1.0, 0.78, 0.9)),
        rockColor, 0.8, 0.4, 0.2
    );

    // Rock formations
    Surface d1 = Surface(
        ellipsoidDist(q-r*vec3(0.55,0.35,0.1),
        r*vec3(0.48,0.45,0.55)),
        rockColor, 0.8, 0.4, 0.2
    );

    Surface d2 = Surface(
        ellipsoidDist(q-r*vec3(-0.45,-0.3,0.5),
        r*vec3(0.4,0.55,0.38)),
        rockColor, 0.8, 0.4, 0.2
    );

    Surface d3 = Surface(
        ellipsoidDist(q-r*vec3(-0.2,0.4,-0.55),
        r*vec3(0.35,0.3,0.4)),
        rockColor, 0.8, 0.4, 0.2
    );

    body = smoothUnionS(body,d1,0.2*r);
    body = smoothUnionS(body,d2,0.18*r);
    body = smoothUnionS(body,d3,0.15*r);

    vec3 craterPositions[6] = vec3[](
        vec3( 0.65, 0.45, 0.55),
        vec3(-0.65, 0.35, 0.35),
        vec3( 0.15,-0.65, 0.65),
        vec3(-0.35,-0.25,-0.85),
        vec3( 0.75,-0.25,-0.25),
        vec3(-0.15, 0.75,-0.45)
    );

    float craterRadii[6] = float[](
        0.13, 0.10, 0.16, 0.12, 0.13, 0.11
    );

    for(int i = 0; i < 6; i++) {

        vec3 cp = craterPositions[i] * r;

        float craterRadius = 1.3*craterRadii[i] * r;

        Surface crater = Surface(
            sphereDist(q, cp, craterRadius),
            rockColor, 0.8, 0.4, 0.2
        );

        body = smoothSubtractionS(body, crater, 0.35*r);
    }

    return body;
}


Surface MainAsteroid(vec3 p, vec3 position, float r, mat4 t){
    vec3 c = opTransf(p-position, inverse(t)) ;
    Surface mainAsteroid = simpleAsteroid(p,position, r*(1),t , vec3(0.12, 0.12, 0.13));

    return mainAsteroid;
}





Surface getDist(vec3 p)
{
    Surface d = Surface(MAX_DIST+1, vec3(0,0,0), 0,0,0);
    
    
    if(SCENE_MODE >= AMBIENT_SCENE){
        //AMBIENT
        vec3 ringColors[5] = vec3[](
            vec3(0.32, 0.52, 0.72), // Ocean blue
            vec3(0.65, 0.87, 0.88), // Ice cyan
            vec3(0.57, 0.48, 0.77), // Lavender
            vec3(0.78, 0.55, 0.77), // Dusty rose
            vec3(0.85, 0.75, 0.95)  // Pale gold
        );

        vec3 planetPosition = vec3(-30,-20,80);
        float planetScale = 8;
        vec3 planetLocal = normalize(p - planetPosition);
        vec3 rotatedToPlanet = opTransf(planetLocal,rotY(3.0*iTime) * rotZ(-15.0));
        
        
        //vec3 ringColor = vec3(0.58, 0.38, 0.72);
        
        int colorId =int(clamp((length(p-planetPosition)-32)/16,0,1)*5);
        vec3 ringColor = ringColors[colorId  ];
        
        
        
        vec3 pl = opTransf(p - planetPosition, rotY(30.0*iTime) * rotZ(-15.0));

        Surface asteroid  = simpleAsteroid(p, vec3(-4,3, 3 ), 0.8, rotY(32+iTime*2), vec3(0.32, 0.33, 0.35));
        Surface asteroid2 = simpleAsteroid(p, vec3(8,-4.5,9), 0.7, rotX(32-iTime*2), vec3(0.38, 0.34, 0.29));
        Surface asteroid3 = simpleAsteroid(p, vec3(-2,0.1, 0.8  ), 1.2,rotZ(32*3-2*iTime), vec3(0.12, 0.12, 0.13));
        Surface asteroid4 = simpleAsteroid(p, vec3(14,3,20), 1.8, rotY(32*4-iTime*4) ,vec3(0.58, 0.56, 0.52));
        Surface asteroid5 = simpleAsteroid(p, vec3(0,-2,22), 0.9, rotX(iTime*5), vec3(0.38, 0.34, 0.29));
        Surface asteroid6 = simpleAsteroid(p, vec3(18,-4.5,40), 1.7, rotZ(32-iTime*2), vec3(0.34, 0.29,0.38));
        //Surface sun = Surface( sphereDist(p,vec3(15,5,30),3), vec3(1,0.9,0),1,1,0);

    //  d = unionS(asteroid, unionS(asteroid2, unionS(asteroid3, unionS(asteroid4, asteroid5))));


        Surface planet = Surface(sphereDist(p, planetPosition, 2*planetScale),planetTexture(toPlanetUV(rotatedToPlanet)), 0.15, 0.7, 0.15);

        Surface outerRing = Surface(cylinderVerticalDist(pl,vec2(6,0.01)*planetScale),ringColor,0.15,0.7, 0.15);
        Surface innerRing = Surface(cylinderVerticalDist(pl,vec2(4,0.3)*planetScale),ringColor, 0.15,0.7, 0.15);
        Surface rings = subtractionS(outerRing, innerRing);


        // vec3 ast = vec3(25,0,60);
        Surface mainAst = MainAsteroid(p, mainAsteroid_position, mainAsteroid_scale, mainAsteroid_rotation);

        if(SCENE_MODE < CHANGE_CRYSTAL){

            Surface AST_CRYSTAL = crystalRock(p , mainAsteroid_position+ opTransf(vec3(0,0.65,-0.45), mainAsteroid_rotation)*mainAsteroid_scale, vec3(0.16,0.48,0.84) ,crystal_scale, mainAsteroid_rotation*rotX(-35));
            mainAst = unionS(AST_CRYSTAL, mainAst);
        }



        d = unionS(d, planet);
        d = unionS(d, mainAst);
        d = unionS(d, rings);   
        d = unionS(asteroid, unionS(asteroid2, unionS(asteroid3, unionS(asteroid4, unionS(asteroid5,unionS(asteroid6,d))))));
    }
  
    if(SCENE_MODE >= PROTAGONIST_ARRIVE_SCENE){
        Surface SPACESHIP_BOUNDING_SPHERE = Surface( sphereDist(p, spaceship_position, 10*spaceship_scale), vec3(0,0,1),1,1,1 );
        if(SPACESHIP_BOUNDING_SPHERE.d < BOUND_MARGIN){

            //spaceship_rotation = findRotation(planetPosition-spaceship_position, true);

           Surface spaceship = Spaceship(p, spaceship_position, spaceship_rotation , scope_rotation, spaceship_scale);


            d = unionS(d, spaceship);
          //  return d;
        }else{
            d = unionS(d, SPACESHIP_BOUNDING_SPHERE);
        }
    }


    if(SCENE_MODE >= ENEMY_APPEAR_SCENE && SCENE_MODE < ESCAPE_SCENE){
        Surface br1 = Bullet(p, enemy_position +normalize(spaceship_position+vec3(0,1,0)-enemy_position-opTransf(vec3(1,-1,0), enemy_rotation))*bullet_2 ,1,rotY(45));
        Surface bl1 = Bullet(p,enemy_position+ normalize(spaceship_position+vec3(0,1,0)-enemy_position-opTransf(vec3(-1,-1,0), enemy_rotation))*bullet_2 ,1,rotY(55));


        Surface br2 = Bullet(p, bullet_3_position + (1-bullet_3_scale)*opTransf(vec3(1,0,0), enemy_rotation),1,rotY(5)*(bullet_3_rotation));
        Surface bl2 = Bullet(p, bullet_3_position + (1-bullet_3_scale)*opTransf(vec3(-1,0,0), enemy_rotation),1,rotY(-5)*(bullet_3_rotation));

        d = unionS(d,bl1); d = unionS(d,br1);
        d = unionS(d,bl2); d = unionS(d,br2);

    }

    if(SCENE_MODE >= MISSILE_SHOT_SCENE && SCENE_MODE < END_SCENE){

        Surface ml1 = Missile(p, missileL_position, 0.2, missileL_scale, missileL_rotation);
        Surface mr1 = Missile(p, missileR_position, 0.2, missileR_scale, missileR_rotation);

        d = unionS(d, ml1);
        d = unionS(d, mr1);
    }


    if(SCENE_MODE >= ENEMY_APPEAR_SCENE && SCENE_MODE < END_SCENE){
        Surface ENEMY_BOUND_SPHERE = Surface(sphereDist(p,enemy_position, 5*enemy_scale ), vec3(0,0,1), 1,1,1);
        if( ENEMY_BOUND_SPHERE.d  <= (BOUND_MARGIN)){
            Surface enemy = Enemy(p, enemy_position, enemy_rotation, enemy_scale);

            if(SCENE_MODE < MISSILE_SHOT_SCENE){
                vec3 leftMissileOffset  = vec3(-0.6, -0.8, -3.5)*enemy_scale;
                vec3 rightMissileOffset = vec3( 0.6, -0.8, -3.5)*enemy_scale;

                // World positions relative to enemy
                vec3 leftMissilePosition = enemy_position + opTransf(leftMissileOffset, enemy_rotation);
                vec3 rightMissilePosition = enemy_position + opTransf(rightMissileOffset, enemy_rotation);

                // Attached missiles
                Surface missile1 = Missile(p, leftMissilePosition, 0.2, 0.6*enemy_scale, enemy_rotation);
                Surface missile2 = Missile(p, rightMissilePosition, 0.2, 0.6*enemy_scale, enemy_rotation);
                d = unionS(d, missile1);
                d = unionS(d, missile2);
            }

            d = unionS(d, enemy);
        }else{
            d = unionS(ENEMY_BOUND_SPHERE,d);
        }
    }

    if(SCENE_MODE == SECOND_EXPLOSION_SCENE){
        Surface explosion2 = Surface(sphereDist(p, enemy_position, explosion), vec3(1,0.5,0),1,0.5,1);
        Surface explosion2_ring = Surface(torusDist(p-enemy_position, vec2(explosion*1.5, 0.5 )), vec3(1,0.5,0),1,0.2,1);
        d = unionS(d, explosion2);
        d = unionS(d, explosion2_ring);


    }



// opTransf(p-vec3(0,0,-1.7), rotX(90))
//    Surface bullet = Bullet(p, vec3(65, 10, 95)+vec3(2,-0.3,-1.6),1,enemy_rotation);
//    Surface bullet = Bullet(p, vec3(65, 10, 95)+opTransf(vec3(0,0,-1.7), rotX(90)),1,enemy_rotation);
//    d = unionS(bullet,d);
   

    if(SCENE_MODE >= ESCAPE_SCENE && SCENE_MODE < END_SCENE){
        // xyz = position, w = radius
        vec4 field[5] = vec4[](
            vec4(5,  4, 20, 2.20),
            vec4( 25,  3.2, 19.1, 1.90),
            vec4(29.2,  6.7, 28.4, 1.60),
            vec4(19.7,  8.8, 22.3, 1.30),
            vec4(2.8,  9.8, 28.0, 0.90)
        //     vec4(19.1,  7.9, 15.2, 1.80),
        //     vec4( 0.5,  0.0, 14.4, 1.50),
        //     vec4(22.4,  9.0,  7.2, 2.20),
        //     vec4(12.3, -1.0,  3.4, 1.00),
        //     vec4( 2.6,  8.1,  1.6, 2.50),
        //     vec4(14.9,  2.2, -7.4, 2.00),
        //     vec4(14.7,  5.0, 29.5, 0.90),   // near the center line, forces a dodge
        //     vec4(20.8,  3.1, 40.4, 0.40),   // close debris
        //     vec4(11.4,  5.8, 41.6, 0.35)    // close debris
        );

        vec3 palette[4] = vec3[](
            vec3(0.32, 0.33, 0.35),
            vec3(0.38, 0.34, 0.29),
            vec3(0.12, 0.12, 0.13),
            vec3(0.34, 0.29, 0.38)
        );

        for(int i = 0; i < 5; i++){
            vec3  c = field[i].xyz;
            float r = field[i].w;

            // cheap bound first, so the rotation math only runs near the rock
            float bd = sphereDist(p, c, 1.2*r);
            if(bd > BOUND_MARGIN){
                d = unionS(d, Surface(bd, vec3(0), 0, 0, 0));
                continue;
            }

            float seed = float(i);
            mat4 rot = rotY(40.0*seed + iTime*(2.0 + mod(seed, 3.0))) *
                    rotX(25.0*seed - iTime*1.5);

            d = unionS(d, simpleAsteroid(p, c, r, rot, palette[i % 4]));
        }
    }




    return d;
}




Surface rayMarching(vec3 Cam, vec3 rd)
{
    float d0 = 0.0;
    vec3 pi = Cam +d0*rd;
    Surface s = getDist(pi);
    int i=0;
    while ((i<MAX_STEPS)&&(s.d>SURF_DIST)&&(d0<MAX_DIST))
    {
        d0+=s.d;
        pi = Cam+d0*rd;
        s=getDist(pi);
        i++;
    }
    if(i==MAX_STEPS) d0=MAX_DIST+1.0;
    s.d=d0;
    return s;
}

vec3 estimateNormal(vec3 p)
{
    Surface sd= getDist(p);

    float dx =  getDist(vec3(p.x+EPSILON*0.1,p.y,p.z)).d-sd.d;
    float dy = getDist(vec3(p.x,p.y+EPSILON*0.1,p.z)).d-sd.d;
    float dz = getDist(vec3(p.x,p.y,p.z+EPSILON*0.1)).d-sd.d;
    return normalize(vec3(dx,dy,dz));
}


//!DEBUGMODE

vec3  getLight(vec3 p,vec3 CamPos, Surface s) {
    vec3 lightPos = (SUN_POSITION+vec3(0,1,0))*50;
    vec3 lightColor = vec3(1,0.9,0.7);

    vec3 ld = lightPos-p;
    float lightDistance = length(ld);
    float fat  =1/lightDistance;
    vec3 l = ld*fat;

    vec3 n = estimateNormal(p);

    float dif = max(dot(n,l),0.0);
    // ambient
    vec3 col = s.color*s.Ka;
    // diffuse
    col += s.color*s.Kd*dif*(500.0*fat);

    float cameraDistance = length(p-CamPos);

    if(cameraDistance <= 15.0 && !DEBUGMODE){
        // Specular:
        vec3 eye = normalize(CamPos-p);
        vec3 R = reflect(-l,n);

        float phi = max(dot(eye,R),0.0);
        col += s.Ks*lightColor*pow(phi,5.0);

        // Shadow ray
        
        Surface sd = rayMarching(p+n*2.0*SURF_DIST,l);
        if(sd.d < lightDistance)
            col *= 0.25;
    }
    return col;
}

mat3 SetCamera(vec3 Look_at, vec3 CamPos)
{
    vec3 cd = normalize(Look_at-CamPos);
    vec3 cv = normalize(cross(vec3(0.0,1.0,0.0),cd));
    vec3 cu = normalize(cross(cd,cv));
    return mat3(cv,cu,cd);
}


float stars(vec2 uv)
{
    vec2 grid = uv * vec2(250.0, 125.0);
    vec2 id = floor(grid);
    vec2 f = fract(grid);

    float h = fract(sin(dot(id, vec2(127.1, 311.7))) * 4358.5453);

    vec2 starPos = vec2(
        fract(h * 17.13),
        fract(h * 31.71)
    );

    float d = length(f - starPos);

    float size = mix(0.015, 0.045, fract(h * 13.7))*2;
    float brightness = step(0.992, h);

    return brightness * (1.0 - smoothstep(0.0, size, d));
}

vec3 spaceTexture(vec3 rd){
    vec3 sunDir = normalize(SUN_POSITION);
    vec3 sunColor = vec3(1.0, 0.9, 0.7);
    float s = max(dot(rd, sunDir), 0.0);
    vec3 bg = mix(vec3(0.09,0.01,0.09), vec3(0.01,0.01,0.09), rd.y*0.5+0.5) * 0.5;
    return bg + sunColor * ( pow(s,800)   * 2.0 + pow(s, 20.0) * 0.15);
}


void main()
{
    vec2 p = (gl_FragCoord.xy-0.5*iResolution)/iResolution.y;

    // vec3 CAMERA= vec3 (3.6*0,3.5-0.5,-5.0);
    // vec3 Target = vec3 (0.0,1,10); // CAM TARGET
    // Target = vec3(0,0,6+3*iTime*0);

    vec3 CAMERA = camera_position;
    vec3 Target = cameraT_position;
    
    float zoom = cameraT_scale;
    vec3 Forward = normalize(Target - CAMERA);
    CAMERA += Forward * zoom;

    vec3 rd = normalize(vec3(p,1.2));

    vec2 mo = iMouse.xy/iResolution.xy+vec2(-0.5);
    float am = mix(0.0,90.0,2*mo.x*iMouse.z);
    float bm = mix(0.0,90.0,2*mo.y*iMouse.z);

    mat4 Mry = rotY(am);
    mat4 Mrx = rotX(bm);
    mat4 M = Mrx*Mry;
    CAMERA=opTransf(CAMERA,M);


    //Target = opTransf(Target, rotY(10.*iTime));
    mat3 Mc = SetCamera( Target ,CAMERA);
    rd = Mc*rd;


    vec3 rdBefore = rd;

    vec3 col;

    Surface s = rayMarching(CAMERA,rd);
    if(s.d<MAX_DIST  )
    {
        vec3 po= CAMERA+s.d*rd;
        col= getLight(po,CAMERA,s);
    }else{
        col = spaceTexture( rd);
        // col = spaceTexture(p+vec2(0.5,0.5));
        // col = planetTexture(p+vec2(0.5,0.5));
    }

    //C = vec4( planetTexture(vec2(p.x+0.5,p.y+0.5)) , 1.0 );

     C = vec4( col*camera_scale, 1.0 );
}

