
#include "Animation.h"

#include <vector>
#include <algorithm>
#include <cmath>

#include <glm/glm.hpp>
#include <glm/gtc/matrix_transform.hpp>

#define EPSILON 0.0001f


// ============================================================
// EASING
// ============================================================

static float applyEasing(float t, Easing easing)
{
    switch (easing) {

        case LINEAR:
            return t;

        case EASE_IN:
            return t * t;

        case EASE_OUT:
            return 1.0f - (1.0f - t) * (1.0f - t);

        case EASE_INOUT:
            return t * t * (3.0f - 2.0f * t);
    }

    return t;
}


// ============================================================
// INTERPOLATION
// ============================================================

static glm::vec3 interpolate(glm::vec3 u, glm::vec3 v,glm::vec3 control,float t) {
    float a = 1.0f - t;
    return u * a * a + control * 2.0f * a * t + v * t * t;
}


// ============================================================
// BEZIER TANGENT
// ============================================================

static glm::vec3 bezierTangent(glm::vec3 u,glm::vec3 v,
    glm::vec3 control, float t) {
    return
        2.0f * (1.0f - t) * (control - u) +
        2.0f * t * (v - control);
}


// ============================================================
// ROTATION
// ============================================================

static glm::mat4 findRotation(glm::vec3 f, bool minusZ)
{
    if (glm::length(f) < EPSILON)
        return glm::mat4(1.0f);

    f = glm::normalize(f);

    float Oy = glm::degrees(atan2(f.x, f.z));

    glm::mat4 Ry = glm::rotate(
        glm::mat4(1.0f),
        glm::radians(-Oy),
        glm::vec3(0, 1, 0)
    );

    glm::vec3 U = glm::vec3(
        Ry * glm::vec4(f, 0.0f)
    );

    float Ox = glm::degrees(atan2(U.y, U.z));

    if (minusZ)
        Oy += 180.0f;

    glm::mat4 R =
        glm::rotate(
            glm::mat4(1.0f),
            glm::radians(Oy),
            glm::vec3(0, 1, 0)
        ) *
        glm::rotate(
            glm::mat4(1.0f),
            glm::radians(Ox),
            glm::vec3(1, 0, 0)
        );

    return R;
}


// ============================================================
// KEYFRAME HANDLER
// ============================================================

static Transform keyFrameHandler(
    const std::vector<Keyframe>& keyframes,
    float currentTime,
    bool minusZ
) {

    const int count = static_cast<int>(keyframes.size());

    // Empty array
    if (count == 0) {
        return {
            glm::vec3(0),
            glm::mat4(1.0f),
            1.0f
        };
    }

    // Single keyframe
    if (count == 1) {
        const Keyframe& a = keyframes[0];

        glm::vec3 forward = a.forward;
        if (glm::length(forward) < EPSILON)
            forward = glm::vec3(0, 0, 1);

        glm::mat4 R =
            glm::rotate(glm::mat4(1.0f), glm::radians(a.rotation.x), glm::vec3(1,0,0)) *
            glm::rotate(glm::mat4(1.0f), glm::radians(a.rotation.y), glm::vec3(0,1,0)) *
            glm::rotate(glm::mat4(1.0f), glm::radians(a.rotation.z), glm::vec3(0,0,1)) *
            findRotation(forward, minusZ);

        return { a.position, R, a.scale };
    }

    // Find active keyframe segment
    int t = 0;

    while (
        t < count - 1 &&
        currentTime >= keyframes[t + 1].time
    ) {
        t++;
    }

    // ========================================================
    // AFTER LAST KEYFRAME
    // ========================================================

    if (t >= count - 1) {

        const Keyframe& a = keyframes[count - 1];

        glm::vec3 forward = a.forward;

        if (glm::length(forward) < EPSILON) {
            forward = a.position -
                      keyframes[count - 2].position;
        }

        glm::mat4 R = findRotation(forward, minusZ);

        R =
            glm::rotate(
                glm::mat4(1.0f),
                glm::radians(a.rotation.x),
                glm::vec3(1, 0, 0)
            ) *
            glm::rotate(
                glm::mat4(1.0f),
                glm::radians(a.rotation.y),
                glm::vec3(0, 1, 0)
            ) *
            glm::rotate(
                glm::mat4(1.0f),
                glm::radians(a.rotation.z),
                glm::vec3(0, 0, 1)
            ) *
            R;

        return {
            a.position,
            R,
            a.scale
        };
    }


    // ========================================================
    // ACTIVE SEGMENT
    // ========================================================

    const Keyframe& a = keyframes[t];
    const Keyframe& b = keyframes[t + 1];

    // Raw interpolation parameter
    float rawU = glm::clamp(
        (currentTime - a.time) / (b.time - a.time),
        0.0f,
        1.0f
    );

    // Apply easing to position interpolation
    float u = applyEasing(rawU, a.easingMode);


    // ========================================================
    // POSITION
    // ========================================================

    glm::vec3 position;

    if (a.isLinear) {

        position = glm::mix(
            a.position,
            b.position,
            u
        );

    } else {

        position = interpolate(
            a.position,
            b.position,
            a.control,
            u
        );
    }


    // ========================================================
    // FORWARD DIRECTION
    // ========================================================

    glm::vec3 forward;

    if (
        glm::length(a.forward) > EPSILON &&
        glm::length(b.forward) > EPSILON
    ) {

        forward = glm::mix(
            a.forward,
            b.forward,
            u
        );

    } else if (a.isLinear) {

        forward = b.position - a.position;

    } else {

        // Tangent of the Bezier curve.
        // Use rawU because the tangent is derived from
        // the original curve parameter.

        forward = bezierTangent(
            a.position,
            b.position,
            a.control,
            rawU
        );
    }

    // Fallback for degenerate tangent
    if (glm::length(forward) < EPSILON)
        forward = b.position - a.position;

    if (glm::length(forward) < EPSILON)
        forward = glm::vec3(0, 0, 1);


    // ========================================================
    // ROTATION AND SCALE
    // ========================================================

    glm::vec3 rotation = glm::mix(
        a.rotation,
        b.rotation,
        u
    );

    float scale = glm::mix(
        a.scale,
        b.scale,
        u
    );

    glm::mat4 R = findRotation(forward, minusZ);

    R =
        glm::rotate(
            glm::mat4(1.0f),
            glm::radians(rotation.x),
            glm::vec3(1, 0, 0)
        ) *
        glm::rotate(
            glm::mat4(1.0f),
            glm::radians(rotation.y),
            glm::vec3(0, 1, 0)
        ) *
        glm::rotate(
            glm::mat4(1.0f),
            glm::radians(rotation.z),
            glm::vec3(0, 0, 1)
        ) *
        R;


    return {
        position,
        R,
        scale
    };
}


// ============================================================
// SPACESHIP KEYFRAMES
// ============================================================

static const float SPACESHIP_BASE_SCALE = 0.3f;

static const std::vector<Keyframe> SP_KEYFRAMES = {

    // Position, Rotation, Scale, Forward, Control, Time, Easing, Linear

    {   glm::vec3(0, 0, -10),
        glm::vec3(0, 0, 0),
        SPACESHIP_BASE_SCALE,
        glm::vec3(0),
        glm::vec3(10, 1, 20),
        5.0f,
        EASE_IN,
        false
    }, 
    {   glm::vec3(15, 3, 35),
        glm::vec3(0, 0, 0),
        SPACESHIP_BASE_SCALE,
        glm::vec3(5, 2, 15),
        glm::vec3(-5, 2, 15),
        11.0f,
        LINEAR,
        true
    }, 
    {   glm::vec3(20, 3, 45),
        glm::vec3(0, 0, 0),
        SPACESHIP_BASE_SCALE,
        glm::vec3(5, 2, 15),
        glm::vec3(-5, 2, 15),
        14.5f,
        LINEAR,
        false
    }, 
    {   glm::vec3(22, 3, 50),
        glm::vec3(0, 0, 0),
        SPACESHIP_BASE_SCALE,
        glm::vec3(27, 3, 65),
        glm::vec3(-5, 2, 15),
        16.5f,
        LINEAR,
        true
    }, 
    {   glm::vec3(27, 3, 65),
        glm::vec3(0, 0, 0),
        SPACESHIP_BASE_SCALE,
        glm::vec3(0,0, 0),
        glm::vec3(30, 2, 70),
        18.0f,
        LINEAR,
        true
    },  
    {   glm::vec3(45, 5, 78),
        glm::vec3(0, 0, 0),
        SPACESHIP_BASE_SCALE,
        glm::vec3(18, 2, 13),
        glm::vec3(18, 2, 13),
        19.5f,
        EASE_OUT,
        true
    }, {   
        glm::vec3(45, 5, 78), glm::vec3(0, 0, 0),SPACESHIP_BASE_SCALE, glm::vec3(18, 2, 13),glm::vec3(44, 5, 78), 28.5f, EASE_IN, false
    }, {   
        glm::vec3(45, 5, 78), glm::vec3(0, 0, 0),SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0),glm::vec3(46, 5, 85), 28.5f, EASE_IN, false
    }, {   
        glm::vec3(42, 5, 82), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(32, 5, 72), 30.0f, LINEAR,false
    }, {   
        glm::vec3(30, 5, 50), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(18, 2, 13), 31.0f, LINEAR,false
    }, {   
        glm::vec3(30, 5, 50), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(18, 2, 13), 35.50f, LINEAR,true
    }, { // missile pursue
        glm::vec3(19, 5, 50), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(25, 2, 35), 36.50f, LINEAR,false
    }, {
        glm::vec3(10, 5, 30), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 38.0f, LINEAR,false
    },{
        glm::vec3(10, 2, 10), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(40, 3, 20), 39.5f, LINEAR,false

    },{
        glm::vec3(30, 4, 30), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(20, 5, 44), 41.0f, LINEAR,false
    },{
        glm::vec3(0, 4, 44), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 42.5f, LINEAR,false
    },{
        glm::vec3(0, 4, 44), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 43.0f, LINEAR,false
    },{
        glm::vec3(20, 5, 40), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(5, 5, 64), 43.0f, LINEAR,true
    },{
        glm::vec3(7.5, 5, 60), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(5, 5, 64), 44.25f, LINEAR,false
    },{
        glm::vec3(5, 20, 64), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 45.0f, LINEAR,true
    },{
        glm::vec3(5, 20, 64), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(5, 2, 50), 47.0f, LINEAR,false
    },{
        glm::vec3(5, 1, 15), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0), glm::vec3(5, 0, 20), 51.0f,LINEAR,true
    },{
        glm::vec3(5, 1, 1), glm::vec3(0, 0, 360), SPACESHIP_BASE_SCALE, glm::vec3(0), glm::vec3(5, 0, 20), 52.0f,LINEAR,true
    },{
        glm::vec3(5, 0, -10), glm::vec3(0, 0, 360), SPACESHIP_BASE_SCALE, glm::vec3(0), glm::vec3(10, 1, 20), 53.0f,EASE_OUT,false
    }
};//     glm::vec3(10, 5, 7)  //glm::vec3(19, 4.5, 46)

// ============================================================
// ENEMY KEYFRAMES
// ============================================================

static const float ENEMY_BASE_SCALE = 0.4f;

static const std::vector<Keyframe> ENEMY_KEYFRAMES = {
    {
        glm::vec3(65, 10, 95), glm::vec3(0,0,0), ENEMY_BASE_SCALE, glm::vec3(-10,-4,-17), glm::vec3(-10,-5,-17),22.5,LINEAR,true,
    }, {
        glm::vec3(65, 10, 95), glm::vec3(0,0,0), ENEMY_BASE_SCALE, glm::vec3(-10,-4,-17), glm::vec3(30,7,72),30.0,LINEAR,true
    }, {
        glm::vec3(65, 10, 95), glm::vec3(0,0,0), ENEMY_BASE_SCALE, glm::vec3(0), glm::vec3(30,4,72),31.0,LINEAR,false
    }, {
        glm::vec3(25, 5, 58), glm::vec3(0,0,0), ENEMY_BASE_SCALE, glm::vec3(5,0,-8), glm::vec3(5,0,8),33.0,LINEAR,true
    }, {
        glm::vec3(23, 5, 56), glm::vec3(0,0,0), ENEMY_BASE_SCALE, glm::vec3(5,0,-8), glm::vec3(5,0,8),33.5,LINEAR,true
    }, {
        glm::vec3(19, 5, 52), glm::vec3(0,0,0), ENEMY_BASE_SCALE, glm::vec3(5,0,-8), glm::vec3(5,0,8),34.5,LINEAR,true
    }, {
        glm::vec3(15, 5, 48), glm::vec3(0,0,0), ENEMY_BASE_SCALE, glm::vec3(5,0,-8), glm::vec3(5,0,8),35.5,LINEAR,true
    },{
        glm::vec3(-5, 5, 80), glm::vec3(0,0,0), ENEMY_BASE_SCALE, glm::vec3(5,0,-8), glm::vec3(5,0,8),43.0,LINEAR,true
    },{
        glm::vec3(5, 5, 64), glm::vec3(0,0,0), ENEMY_BASE_SCALE, glm::vec3(5,0,-8), glm::vec3(5,0,8),45.0,LINEAR,true
    },
};

// ============================================================
// MISSILE KEYFRAMES vec3(-0.6, -0.8, -3.5)*enemy_scale
// ============================================================
static const std::vector<Keyframe> MISSILE_LEFT_KEYFRAMES = {
    { glm::vec3(23.54, 4.68, 54.69), glm::vec3(0,0,0), 0.24f, glm::vec3(5,0,-8), glm::vec3(0), 33.5, LINEAR, true },
    { glm::vec3(19.54, 4.48, 50.69), glm::vec3(0,0,0), 0.24f, glm::vec3(5,0,-8), glm::vec3(0), 34.5, LINEAR, true },
    { glm::vec3(5.54, 4.48, 22.69), glm::vec3(0,0,0), 0.24f, glm::vec3(5,0,-8), glm::vec3(0), 35.5, LINEAR, true },

    { glm::vec3(29, 5, 50), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(17, 2, 13), 35.50f, LINEAR,true },
    { // missile pursue
        glm::vec3(18, 5, 50), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(29, 2, 45), 37.0f, LINEAR,false
    }, {
        glm::vec3(9, 5, 30), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-16, 3, 25), 38.5f, LINEAR,false
    },{
        glm::vec3(9, 2, 10), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(44, 3, 20), 40.0f, LINEAR,false

    },{
        glm::vec3(29, 4, 30), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(14, 5, 45), 41.5f, LINEAR,false
    },{
        glm::vec3(-1, 4, 44), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-11, 3, 20), 43.0f, LINEAR,false
    },{
        glm::vec3(19, 5, 40), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-11, 3, 20), 43.0f, LINEAR,false
    } ,{ //
        glm::vec3(19, 5, 40), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(5, 5, 64), 43.5f, LINEAR,true
    },{
        glm::vec3(6.75, 5, 60), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(5, 5, 64), 44.75f, LINEAR,false
    },{
        glm::vec3(5, 5, 64), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 45.0f, LINEAR,false
    }
    
};
// 1 0 2 // 5 10
static const std::vector<Keyframe> MISSILE_RIGHT_KEYFRAMES = {
    { glm::vec3(23.95, 4.68, 54.94), glm::vec3(0,0,0), 0.24f, glm::vec3(5,0,-8), glm::vec3(0), 33.5, LINEAR, true },
    { glm::vec3(19.95, 4.48, 50.94), glm::vec3(0,0,0), 0.24f, glm::vec3(5,0,-8), glm::vec3(0), 34.5, LINEAR, true },
    { glm::vec3(5.95, 4.48, 22.94), glm::vec3(0,0,0), 0.24f, glm::vec3(5,0,-8), glm::vec3(0), 35.5, LINEAR, true },
     { glm::vec3(31, 5, 50), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(19, 2, 13), 35.50f, LINEAR,true },
    { // missile pursue
        glm::vec3(20, 5, 50), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(31, 2, 45), 37.0f, LINEAR,false
    }, {
        glm::vec3(11, 5, 30), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-14, 3, 25), 38.5f, LINEAR,false
    },{
        glm::vec3(11, 2, 10), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(46, 3, 20), 40.0f, LINEAR,false

    },{
        glm::vec3(31, 4, 30), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(16, 5, 45), 41.5f, LINEAR,false
    },{
        glm::vec3(1, 4, 44), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-11, 3, 20), 43.0f, LINEAR,false
    },{
        glm::vec3(21, 5, 40), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-11, 3, 20), 43.0f, LINEAR,false
    },{ //
        glm::vec3(21, 5, 40), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(5, 5, 64), 43.5f, LINEAR,true
    },{
        glm::vec3(7.75, 5, 60), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(5, 5, 64), 44.75f, LINEAR,false
    },{
        glm::vec3(5, 5, 64), glm::vec3(0, 0, 0), SPACESHIP_BASE_SCALE, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 45.0f, LINEAR,false
    }
};

// ============================================================
// MAIN ASTEROID KEYFRAMES
// ============================================================

const static std::vector<Keyframe> MAIN_ASTEROID_KEYFRAMES = { 
    {glm::vec3(25,0,80),glm::vec3(0,30,0),4,glm::vec3(1,0,0), glm::vec3(25,0,60),  0, LINEAR, true},
    {glm::vec3(25,0,80),glm::vec3(0,35,0),4, glm::vec3(1,0,0), glm::vec3(1,0,0), 17, LINEAR, false},
    {glm::vec3(45,0,80),glm::vec3(0,45,10),4, glm::vec3(1,0,0), glm::vec3(1,0,0), 17, LINEAR, true}, 
    {glm::vec3(45,0,80),glm::vec3(0,45,10),4, glm::vec3(1,0,0), glm::vec3(1,0,0), 45, LINEAR, true}, 
    {glm::vec3(25,0,80),glm::vec3(0,45,10),4, glm::vec3(1,0,0), glm::vec3(1,0,0), 45, LINEAR, true}, 
    
      };

// apenas rotacionará, quando ser atingida, será arremessada e escalonada para EPSILON/não será mais renderizada, sua posição equivale ao offset.
const static std::vector<Keyframe> SCOPE_KEYFRAMES = {
    {glm::vec3(0,0,0), glm::vec3(0,0,0), 1, glm::vec3(0,0,0),glm::vec3(0,0,0),11.5f, LINEAR, false },
    {glm::vec3(0,0,0), glm::vec3(0,-165,0), 1, glm::vec3(0,0,0),glm::vec3(0,0,0),12.0f, LINEAR, false },
    {glm::vec3(0,0,0), glm::vec3(0,-165,0), 1, glm::vec3(0,0,0),glm::vec3(0,0,0),12.5f, LINEAR, false },
    {glm::vec3(0,0,0), glm::vec3(0,-15,0), 1, glm::vec3(0,0,0),glm::vec3(0,0,0),13.0f, LINEAR, false },
    {glm::vec3(0,0,0), glm::vec3(0,-15,0), 1, glm::vec3(0,0,0),glm::vec3(0,0,0),13.5f, LINEAR, false },
    {glm::vec3(0,0,0), glm::vec3(0,-70,0), 1, glm::vec3(0, 0, 0),glm::vec3(0,0,0),14.0f, LINEAR, false },
    {glm::vec3(0,0,0), glm::vec3(0,-70,0), 1, glm::vec3(0, 0, 0),glm::vec3(0,0,0),16.5f, LINEAR, false },
    {glm::vec3(0,0,0), glm::vec3(0,0,0), 1, glm::vec3(0, 0, 0),glm::vec3(0,0,0),18.0f, LINEAR, false }

};


// camera rotation actually is useless, rotation will be computed by inverse(FORWARD)
const static std::vector<Keyframe> CAMERA_KEYFRAMES = {
    {
        glm::vec3(0,3.5-0.5,-5.0), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(0), 0, LINEAR, true
    },{
        glm::vec3(0,3.5-0.5,-5.0), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(0), 2, LINEAR, true
    },{
        glm::vec3(3.6*0,3.5-0.5,-5.0), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 4, LINEAR, true
    },{
        glm::vec3(3.6*0,3.5-0.5,-5.0), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 10.99999, LINEAR, true
    },{
        glm::vec3(22, 5, 35), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 11, LINEAR, true
    },{
        glm::vec3(27, 5, 45), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 14.5f, LINEAR, true
    },{
        glm::vec3(27, 5, 45), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 16.5f, LINEAR, true
    },{
        glm::vec3(29, 5, 51), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 16.5f, LINEAR, true
    },{
        glm::vec3(29, 5, 51), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 18.0f, LINEAR, true
    },{
        glm::vec3(55, 5, 78), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 18.0f, LINEAR, true
    },    {
        glm::vec3(55, 5, 78), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 22.5f, LINEAR, true
    },    {
        glm::vec3(58, 8, 94), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 22.5f, LINEAR, true
    },    {
        glm::vec3(58, 8, 94), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 26.5f, LINEAR, true
    },{
        glm::vec3(55, 9, 78), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 26.5f, LINEAR, true
    },{
        glm::vec3(55, 9, 78), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 33.0f, LINEAR, true
    },{
        glm::vec3(29, 4.5, 56), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 33.0f, LINEAR, true
    },{
        glm::vec3(27, 4.5, 54), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 33.5f, LINEAR, true
    },{
        glm::vec3(23, 4.5, 50), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 34.5f, LINEAR, true
    },{
        glm::vec3(19, 4.5, 46), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 35.5f, LINEAR, true
    },{
        glm::vec3(19, 4.5, 46), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 35.5f, LINEAR, true
    },{
        glm::vec3(19, 4.5, 46), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 43.0f, LINEAR, true
    },{
        glm::vec3(13, 6, 69), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 43.0f, LINEAR, true
    },{
        glm::vec3(13, 6, 69), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 47.50f, LINEAR, true
    },{
        glm::vec3(0,3.5-0.5,-5.0), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 47.5, LINEAR, true
    },{
        glm::vec3(0,3.5-0.5,-5.0), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(0), 53.0, LINEAR, true
    },{
        glm::vec3(0,3.5-0.5,-5.0), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(0), 55.0, EASE_OUT, true
    } //(5, 5, 64)
};
const static std::vector<Keyframe> CAMERA_TARGET_KEYFRAMES = {
    {
        glm::vec3(0,0,6), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(0), 0, LINEAR, true
    },{
        glm::vec3(0,0,6), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(0), 2, LINEAR, true
    },{
        glm::vec3(0,0,6), glm::vec3(0),2,glm::vec3(0,0,6), glm::vec3(0), 10.99999, LINEAR, true
    },{
        glm::vec3(15, 3.5, 35), glm::vec3(0),3,glm::vec3(0,0,6), glm::vec3(0), 11, LINEAR, true
    },{
        glm::vec3(20, 3.5, 45), glm::vec3(0),3,glm::vec3(0,0,6), glm::vec3(0), 14.49999, LINEAR, true
    },{
        glm::vec3(25, 2, 80), glm::vec3(0),3,glm::vec3(0,0,6), glm::vec3(0), 14.5, LINEAR, true
    },{
        glm::vec3(25, 2, 80), glm::vec3(0),3,glm::vec3(0,0,6), glm::vec3(0), 15.0, LINEAR, true
    },{
        glm::vec3(25, 2, 80), glm::vec3(0),15,glm::vec3(0,0,6), glm::vec3(0), 15.5, LINEAR, true
    },{
        glm::vec3(25, 2, 80), glm::vec3(0),15,glm::vec3(0,0,6), glm::vec3(0), 16.5, LINEAR, true
    },{
        glm::vec3(22, 3.5, 50), glm::vec3(0),3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 16.5, LINEAR, true
    },{
        glm::vec3(23, 3.5, 60), glm::vec3(0),-3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 18.0, EASE_OUT, true
    },{
        // glm::vec3(45, 0, 80), glm::vec3(0),-5,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 18.0, EASE_OUT, true
        glm::vec3(45, 2.5, 79), glm::vec3(0),-2,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 18.0, EASE_OUT, true
    },{
        // glm::vec3(45, 0, 80), glm::vec3(0),-5,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 22.5, EASE_OUT, true
        glm::vec3(45, 2.5, 79), glm::vec3(0),-2,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 22.5, EASE_OUT, true
    },{
        glm::vec3(65, 10, 95), glm::vec3(0),-5,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 22.5, EASE_OUT, true
    },{
        glm::vec3(65, 10, 95), glm::vec3(0),-5,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 23.0, EASE_OUT, true
    },{
        glm::vec3(65, 10, 95), glm::vec3(0),3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 24, EASE_OUT, true
    },{
        glm::vec3(65, 10, 95), glm::vec3(0),3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 24.5, EASE_OUT, true
    },{
        glm::vec3(65, 10, 95), glm::vec3(0),3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 26.5, EASE_OUT, true
    },{
        glm::vec3(45, 5, 79), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 26.5, EASE_OUT, true
    },{
        glm::vec3(45, 5, 79), glm::vec3(0),1,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 33, EASE_OUT, true
    },{
        glm::vec3(25, 5, 57), glm::vec3(0),-3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 33, LINEAR, true
    },{
        glm::vec3(23, 5, 55), glm::vec3(0),-3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 33.5, LINEAR, true
    },{
        glm::vec3(19, 5, 51), glm::vec3(0),-3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 34.5, LINEAR, true
    },{
        glm::vec3(15, 5, 47), glm::vec3(0),-3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 35.5, LINEAR, true
    },{
        glm::vec3(10, 5, 7), glm::vec3(0),-3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 35.5, LINEAR, true
    },{
        glm::vec3(10, 5, 7), glm::vec3(0),-3,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 36.5, LINEAR, true
    },{ // missile
        glm::vec3(10, 5, 30), glm::vec3(0, 0, 0), -3, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 38.0f, LINEAR,false
    },{
        glm::vec3(10, 2, 10), glm::vec3(0, 0, 0), -3, glm::vec3(0, 0, 0), glm::vec3(40, 3, 20), 39.5f, LINEAR,false
    },{
        glm::vec3(30, 4, 30), glm::vec3(0, 0, 0), -3, glm::vec3(0, 0, 0), glm::vec3(20, 5, 4), 41.0f, LINEAR,false
    },{
        glm::vec3(16, 4, 14), glm::vec3(0, 0, 0), -3, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 42.5f, LINEAR,true
    },{
        glm::vec3(16, 4, 14), glm::vec3(0, 0, 0), -3, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 43.0f, LINEAR,true
    },{
        glm::vec3(5, 6, 64), glm::vec3(0, 0, 0), -3, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 43.0f, LINEAR,true
    },{
        glm::vec3(5, 6, 64), glm::vec3(0, 0, 0), -3, glm::vec3(0, 0, 0), glm::vec3(-10, 3, 20), 47.50f, LINEAR,true
    },{
        glm::vec3(0,0,6), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(0), 47.50f, LINEAR, true
    }
};


// ============================================================
// BULLETS ANIMATION
// ============================================================

// offset
const static std::vector<Keyframe> BULLET_1_KEYFRAMES = {
    {
        glm::vec3(0), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 25, LINEAR, true
    },  {
        glm::vec3(0), glm::vec3(0),20,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 25.4, LINEAR, true
    }, {
        glm::vec3(0), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 25.4, LINEAR, true
    },  {
        glm::vec3(0), glm::vec3(0),20,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 26.0, LINEAR, true
    },  
};

const static std::vector<Keyframe> BULLET_2_KEYFRAMES = {
    {
        glm::vec3(0), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 27, LINEAR, true
    },  {
        glm::vec3(0), glm::vec3(0),80,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 27.5, LINEAR, true
    }
};

const static std::vector<Keyframe> BULLET_3_KEYFRAMES = {
    {
        glm::vec3(65, 1000, 95), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 27.5, LINEAR, true
    },  {
        glm::vec3(65, 10, 95), glm::vec3(0),0,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 27.5, LINEAR, true
    },  {
        // glm::vec3(45, 5.6, 78), glm::vec3(0),1,glm::vec3(-20,-4.4,-17)*0, glm::vec3(23.5, 2, 55), 28 , LINEAR, true
        glm::vec3(45, 5.6, 78), glm::vec3(0),1,glm::vec3(0), glm::vec3(23.5, 2, 55), 28 , LINEAR, true
    }
};

// ============================================================
// EXPLOSION ANIMATION
// ============================================================

const static std::vector<Keyframe> EXPLOSION_KEYFRAMES = {
    {
        glm::vec3(65, 1000, 95), glm::vec3(0),0.01,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 27.9, EASE_IN, true
    },  {
        glm::vec3(65, 10, 95), glm::vec3(0),2,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 28.2, LINEAR, true
    },{
        glm::vec3(65, 1000, 95), glm::vec3(0),0.01,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 44.9, EASE_IN, true
    },  {
        glm::vec3(65, 10, 95), glm::vec3(0),10,glm::vec3(0,0,6), glm::vec3(23.5, 2, 55), 45.8, LINEAR, true
    }, 
};


// ============================================================
// CLAW ANIMATION
// ============================================================

const static std::vector<Keyframe> CLAW1_KEYFRAMES = {
    { glm::vec3(70,90,0),glm::vec3(0), 1,glm::vec3(0),glm::vec3(0),19.5, LINEAR, true},
    { glm::vec3(0,105,0),glm::vec3(0), 1,glm::vec3(0),glm::vec3(0),20.5, LINEAR, true},
    { glm::vec3(0,105,0),glm::vec3(0), 1,glm::vec3(0),glm::vec3(0),21, LINEAR, true},
    { glm::vec3(0,105,0),glm::vec3(0), 1,glm::vec3(0),glm::vec3(0),21.5, LINEAR, true},
    { glm::vec3(70,90,0),glm::vec3(0), 1,glm::vec3(0),glm::vec3(0),22, LINEAR, true},

};
const static std::vector<Keyframe> CLAW2_KEYFRAMES = {
    { glm::vec3(0,0,140), glm::vec3(0,0,0) ,1,glm::vec3(0),glm::vec3(0),19.5, LINEAR, true},
    { glm::vec3(0,0,50), glm::vec3(0,0,0) ,1,glm::vec3(0),glm::vec3(0),20.5, LINEAR, true},
    { glm::vec3(0,0,50), glm::vec3(0,0,0) ,1,glm::vec3(0),glm::vec3(0),21, LINEAR, true},
    { glm::vec3(0,0,50), glm::vec3(0,0,0) ,1,glm::vec3(0),glm::vec3(0),21.5, LINEAR, true},
    { glm::vec3(0,0,140), glm::vec3(0,0,0) ,1,glm::vec3(0),glm::vec3(0),22, LINEAR, true},

};
const static std::vector<Keyframe> CLAW3_KEYFRAMES = {
    { glm::vec3(20,90,0), glm::vec3(0,0,0) ,0,glm::vec3(0),glm::vec3(0),19.5, LINEAR, true},
    { glm::vec3(50,65,0), glm::vec3(0,0,0) ,1,glm::vec3(0),glm::vec3(0),20.5, LINEAR, true},
    { glm::vec3(50,65,0), glm::vec3(0,0,0) ,0.2,glm::vec3(0),glm::vec3(0),21, LINEAR, true},
    { glm::vec3(50,65,0), glm::vec3(0,0,0) ,0.2,glm::vec3(0),glm::vec3(0),21.5, LINEAR, true},
    { glm::vec3(20,90,0), glm::vec3(0,0,0) ,0.2,glm::vec3(0),glm::vec3(0),22, LINEAR, true},

};


// ============================================================
// PUBLIC ANIMATION INTERFACE
// ============================================================

Transform updateSpaceship(float currentTime)
{
    return keyFrameHandler(
        SP_KEYFRAMES,
        currentTime,
        true
    );
}
Transform updateEnemy(float currentTime)
{
    return keyFrameHandler(
        ENEMY_KEYFRAMES,
        currentTime,
        true
    );
}


Transform updateMainAsteroid(float currentTime){
    return keyFrameHandler(
        MAIN_ASTEROID_KEYFRAMES,
        currentTime,
        true

    );

}

Transform updateScope(float currentTime){
    return keyFrameHandler(
        SCOPE_KEYFRAMES,
        currentTime,
        false

    );

}

Transform updateCamera(float currentTime){
    
    return keyFrameHandler(
        CAMERA_KEYFRAMES,
        currentTime,
        false
    );

}
Transform updateCameraTarget(float currentTime){
    return keyFrameHandler(
        CAMERA_TARGET_KEYFRAMES,
        currentTime,
        false
    );

}
Transform updateClawAngle1(float currentTime){

    return keyFrameHandler(
        CLAW1_KEYFRAMES, currentTime,false);

}
Transform updateClawAngle2(float currentTime){
    return keyFrameHandler(
        CLAW2_KEYFRAMES, currentTime,false);

}
Transform updateClawAngle3(float currentTime){
    return keyFrameHandler(
        CLAW3_KEYFRAMES, currentTime,false);

}
Transform updateBullet1(float currentTime){
    return keyFrameHandler(
        BULLET_1_KEYFRAMES, currentTime,false);

}
Transform updateBullet2(float currentTime){
    return keyFrameHandler(
        BULLET_2_KEYFRAMES, currentTime,false);

}
Transform updateBullet3(float currentTime){
    return keyFrameHandler(
        BULLET_3_KEYFRAMES, currentTime,true);

}

Transform updateExplosion(float currentTime){
    return keyFrameHandler(
        EXPLOSION_KEYFRAMES, currentTime,true);

}

Transform updateMissileL(float currentTime){
    return keyFrameHandler(
        MISSILE_LEFT_KEYFRAMES, currentTime,true);
}
Transform updateMissileR(float currentTime){
    return keyFrameHandler(
        MISSILE_RIGHT_KEYFRAMES, currentTime,true);
}





int updateSceneMode(float currentTime){
    if(currentTime < 7.0) return AMBIENT_SCENE;
    if(currentTime < 19.5) return PROTAGONIST_ARRIVE_SCENE;
    if(currentTime < 21) return EXTRACTION_SCENE;
    if(currentTime < 22.0) return CHANGE_CRYSTAL;
    if(currentTime < 27.9) return ENEMY_APPEAR_SCENE;
    if(currentTime < 28.2) return SCOPE_EXPLOSION_SCENE;
    if(currentTime < 33.5) return ESCAPE_SCENE;
    if(currentTime < 45.0) return MISSILE_SHOT_SCENE;
    if(currentTime < 45.6) return SECOND_EXPLOSION_SCENE;
    return END_SCENE;
    // return END_SCENE;
}

