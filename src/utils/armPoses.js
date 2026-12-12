import { Euler, MathUtils, Quaternion, Vector3 } from 'three';

const alongBone = new Vector3(0, 1, 0);
const wristAxis = new Vector3(1, 0, 0);
const rotation = (x, y, z) => new Quaternion().setFromEuler(new Euler(x, y, z));

// Built once for each side of the bundled rig. The target is the wrist offset
// from the shoulder in the avatar's rest axes. The pole gives the elbow room
// to fold away from the torso as the hand moves toward the face.
function armController(arm, forearm, hand, sign) {
  const parent = arm.parent.getWorldQuaternion(new Quaternion());
  const relaxed = rotation(1.39, sign * .11, -sign * .055);
  const base = parent.clone().multiply(relaxed);
  const upper = forearm.position.length();
  const lower = hand.position.length();

  function reach(x, y, z, outward = .56) {
    const wrist = new Vector3(sign * x, y, z);
    const distance = MathUtils.clamp(wrist.length(), Math.abs(upper - lower) + .001, upper + lower - .001);
    const axis = wrist.normalize();
    const pole = new Vector3(sign * outward, -1, -.12).projectOnPlane(axis).normalize();
    const along = (upper ** 2 - lower ** 2 + distance ** 2) / (2 * distance);
    const elbow = axis.clone().multiplyScalar(along).addScaledVector(pole, Math.sqrt(Math.max(0, upper ** 2 - along ** 2)));
    const foreDirection = axis.multiplyScalar(distance).sub(elbow).normalize();
    const aim = new Quaternion().setFromUnitVectors(alongBone.clone().applyQuaternion(base), elbow.normalize());
    const world = aim.multiply(base);
    const relative = foreDirection.applyQuaternion(world.clone().invert());
    return {
      arm: parent.clone().invert().multiply(world),
      forearm: new Quaternion().setFromUnitVectors(alongBone, relative)
    };
  }

  const idle = { arm: relaxed, forearm: rotation(.24, 0, sign * .065) };
  const poses = {
    idle,
    nearFace: reach(-.112, .018, .195, .3),
    sendKiss: reach(-.075, -.069, .422, .28),
    open: reach(.109, -.11, .408, .38),
    hug: reach(-.145, -.134, .395, .8),
    cuddle: reach(-.302, -.17 + sign * .054, .217, .08),
    chest: reach(-.185, -.158, .20, .28),
    wave: reach(.122, .07, .278, .6),
    celebrate: reach(.15, .174, .31, .45),
    dance: reach(.07, -.25, .33, 1.3),
    talk: reach(-.02, -.25, .31, .55),
    laugh: reach(-.124, -.336, .221, .25),
    startled: reach(.082, -.27, .235, 1.2),
    listen: reach(-.042, .012, .127, .6)
  };
  const targetArm = new Quaternion(), targetForearm = new Quaternion();
  const swing = new Quaternion();
  const handRest = hand.quaternion.clone();
  const right = sign < 0;
  return (action, elapsed, t, delta, volume) => {
    let from = idle, to = idle, blend = 0;
    const beat = Math.sin(elapsed * 5 + sign * 1.4);
    if (action === 'dance') {
      from = poses.dance;
      to = poses.wave;
      blend = .5 + .5 * beat;
    } else if (action === 'hug') {
      from = poses.open;
      to = poses.hug;
      blend = MathUtils.smoothstep(elapsed, .43, 1.22);
    } else if (action === 'cuddle' || action === 'annoyed') {
      from = poses.cuddle;
    } else if (action === 'celebrating') {
      from = poses.celebrate;
    } else if (action === 'surprised' || action === 'hurt_comical') {
      from = poses.startled;
    } else if (right) {
      if (action === 'kiss') {
        from = poses.nearFace;
        to = poses.sendKiss;
        blend = MathUtils.smoothstep(elapsed, .68, 1.18);
      } else if (action === 'thinking' || action === 'eating') from = poses.nearFace;
      else if (action === 'blush' || action === 'loveNote') from = poses.chest;
      else if (action === 'wave') from = poses.wave;
      else if (action === 'listening') from = poses.listen;
      else if (action === 'laugh') from = poses.laugh;
      else if (action === 'talking' || volume > .05) {
        to = poses.talk;
        blend = Math.min(.88, .52 + volume * .35 + .1 * Math.sin(t * 3));
      }
    }

    targetArm.copy(from.arm).slerp(to.arm, blend);
    targetForearm.copy(from.forearm).slerp(to.forearm, blend);
    if (from === idle) {
      swing.setFromAxisAngle(alongBone, sign * .05 + .022 * Math.sin(t * .8));
      targetArm.multiply(swing);
    }
    const smoothing = 1 - Math.exp(-7.5 * delta);
    arm.quaternion.slerp(targetArm, smoothing);
    forearm.quaternion.slerp(targetForearm, smoothing);
    const waving = right && action === 'wave';
    swing.setFromAxisAngle(wristAxis, waving ? Math.sin(elapsed * 9) * .42 : 0);
    hand.quaternion.slerp(swing.premultiply(handRest), smoothing);
  };
}

export function createArmPoses(bones) {
  const left = armController(bones.leftArm, bones.leftForeArm, bones.leftHand, 1);
  const right = armController(bones.rightArm, bones.rightForeArm, bones.rightHand, -1);
  let previous, elapsed = 0;
  return (action, t, delta, volume, reducedMotion) => {
    if (previous !== action) elapsed = 0;
    previous = action;
    elapsed = reducedMotion ? 1.3 : elapsed + delta;
    left(action, elapsed, t, delta, volume);
    right(action, elapsed, t, delta, volume);
    return action === 'dance' ? Math.sin(elapsed * 5) : 0;
  };
}
