/* Public API for Canvas games. Time is measured in seconds, positions in native art pixels. */
(function (global) {
  function face(dx,dy) {
    if (Math.abs(dx)>Math.abs(dy)) return dx<0?'left':'right';
    return dy<0?'up':'down';
  }
  class Door {
    constructor() { this.progress=0; this.target=0; }
    open() { this.target=1; }
    close() { this.target=0; }
    update(dt) {
      const delta=Math.min(Math.abs(this.target-this.progress),Math.max(0,dt)/0.36);
      this.progress+=Math.sign(this.target-this.progress)*delta;
    }
    get frame() { return Math.round(this.progress*3); }
    get openFully() { return this.progress===1; }
    get closed() { return this.progress===0; }
  }
  class Patrol {
    constructor(points,speed=17,rest=0.7) {
      this.points=points; this.speed=speed; this.rest=rest;
      [this.x,this.y]=points[0]; this.next=points.length>1?1:0;
      this.wait=rest; this.direction='down'; this.distance=0; this.moving=false; this.talking=false;
    }
    talkTo(x,y) { this.talking=true; this.moving=false; this.direction=face(x-this.x,y-this.y); }
    resume() { this.talking=false; this.wait=0.35; }
    update(dt,canEnter=()=>true) {
      this.moving=false;
      if(this.talking || this.points.length<2) return;
      if(this.wait>0) { this.wait-=dt;return; }
      const [tx,ty]=this.points[this.next];
      const dx=tx-this.x,dy=ty-this.y;
      const len=Math.hypot(dx,dy);
      const step=Math.min(len,this.speed*dt);
      if(len>0) {
        this.direction=face(dx,dy);
        const x=this.x+dx*step/len,y=this.y+dy*step/len;
        if(!canEnter(x,y,this)) return;
        this.x=x;this.y=y;this.distance+=step;this.moving=true;
      }
      if(step===len) { this.next=(this.next+1)%this.points.length;this.wait=this.rest; }
    }
    get frame() {
      return this.direction+'_'+(this.moving?['stand','step1','stand','step2'][Math.floor(this.distance/3)%4]:'stand');
    }
  }
  global.DokdoAnimation={Door,Patrol,face};
})(globalThis);
