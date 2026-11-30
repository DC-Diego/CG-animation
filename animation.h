
#pragma once

#include <glm/glm.hpp>

enum Easing {
    LINEAR,
    EASE_IN,
    EASE_OUT,
    EASE_INOUT
};


enum SCENE_MODE{
    AMBIENT_SCENE,
    PROTAGONIST_ARRIVE_SCENE,
    EXTRACTION_SCENE,
    CHANGE_CRYSTAL,
    ENEMY_APPEAR_SCENE,
    SCOPE_EXPLOSION_SCENE,
    ESCAPE_SCENE,
    MISSILE_SHOT_SCENE,
    SECOND_EXPLOSION_SCENE,
    END_SCENE
}; 

struct Keyframe {
    glm::vec3 position;
    glm::vec3 rotation;
    float scale;
    glm::vec3 forward;
    glm::vec3 control;
    float time;
    Easing easingMode;
    bool isLinear;
};

struct Transform {
    glm::vec3 position;
    glm::mat4 rotation;
    float scale;
};

Transform updateSpaceship(float currentTime);
Transform updateEnemy(float currentTime);
Transform updateMainAsteroid(float currentTime);
Transform updateScope(float currentTime);
Transform updateCamera(float currentTime);
Transform updateCameraTarget(float currentTime);

int updateSceneMode(float currentTime);

Transform updateClawAngle1(float currentTime);
Transform updateClawAngle2(float currentTime);
Transform updateClawAngle3(float currentTime);
Transform updateBullet1(float currentTime);
Transform updateBullet2(float currentTime);
Transform updateBullet3(float currentTime);
Transform updateExplosion(float currentTime);

Transform updateMissileL(float currentTime);
Transform updateMissileR(float currentTime);