
/* =========================================
   ELDORIA MOBILE - GAME ENGINE
========================================= */

const canvas=document.getElementById("world-canvas");
const ctx=canvas.getContext("2d");

const mini=document.getElementById("minimap");
const mctx=mini.getContext("2d");

const Game = {

    running:false,
    paused:false,

    player:{
        x:1600,
        y:1300,
        health:100,
        stamina:100,
        level:1,
        speed:3,
        direction:"down"
    },

    camera:{x:0,y:0},

    joystick:{x:0,y:0},
    sprinting:false,

    inventory:["Wood","Stone","Apple"],

    nearbyNPC:null,
    dialogIndex:0,

    lastTime:0,

    init() {
        this.resize();

        window.addEventListener("resize",()=>this.resize());

        this.setupJoystick();
        this.setupButtons();

        this.renderInventory();
    },

    resize() {
        const dpr=Math.min(window.devicePixelRatio||1,2);

        canvas.width=Math.floor(innerWidth*dpr);
        canvas.height=Math.floor(innerHeight*dpr);

        canvas.style.width=innerWidth+"px";
        canvas.style.height=innerHeight+"px";

        ctx.setTransform(dpr,0,0,dpr,0,0);
    },

    setupJoystick() {
        const zone=document.getElementById("joystick-zone");
        const knob=document.getElementById("joystick-knob");

        let pointer=null;

        const update=e=>{
            if(pointer!==e.pointerId) return;

            const rect=zone.getBoundingClientRect();

            const centerX=rect.left+rect.width/2;
            const centerY=rect.top+rect.height/2;

            let dx=e.clientX-centerX;
            let dy=e.clientY-centerY;

            const max=42;
            const length=Math.hypot(dx,dy);

            if(length>max) {
                dx=dx/length*max;
                dy=dy/length*max;
            }

            this.joystick.x=dx/max;
            this.joystick.y=dy/max;

            knob.style.transform=
                `translate(${dx}px,${dy}px)`;
        };

        const reset=e=>{
            if(pointer!==e.pointerId) return;

            pointer=null;
            this.joystick.x=0;
            this.joystick.y=0;
            knob.style.transform="translate(0px,0px)";
        };

        zone.addEventListener("pointerdown",e=>{
            e.preventDefault();

            if(pointer!==null) return;

            pointer=e.pointerId;
            zone.setPointerCapture(pointer);
            update(e);
        });

        zone.addEventListener("pointermove",update);
        zone.addEventListener("pointerup",reset);
        zone.addEventListener("pointercancel",reset);
    },

    setupButtons() {
        const bindHold=(id,callback)=>{
            const el=document.getElementById(id);

            el.addEventListener("pointerdown",e=>{
                e.preventDefault();
                callback(true);
            });

            ["pointerup","pointercancel","pointerleave"].forEach(event=>{
                el.addEventListener(event,()=>{
                    callback(false);
                });
            });
        };

        bindHold("sprint-button",v=>{
            this.sprinting=v;
        });

        document.getElementById("interact-button")
            .addEventListener("pointerdown",e=>{
                e.preventDefault();
                this.interact();
            });

        document.getElementById("inventory-button")
            .addEventListener("pointerdown",e=>{
                e.preventDefault();
                this.toggleInventory();
            });

        document.getElementById("close-inventory")
            .onclick=()=>this.toggleInventory();

        document.getElementById("pause-button")
            .onclick=()=>this.togglePause();

        document.getElementById("resume-game")
            .onclick=()=>this.togglePause();

        document.getElementById("save-game")
            .onclick=()=>this.save();

        document.getElementById("exit-game")
            .onclick=()=>this.exit();

        document.getElementById("dialog-next")
            .onclick=()=>this.nextDialog();
    },

    start() {
        this.running=true;
        this.paused=false;
        this.lastTime=0;

        this.hidePanels();

        requestAnimationFrame(t=>this.loop(t));
    },

    hidePanels() {
        [
            "pause-menu",
            "inventory-panel",
            "dialog-box",
            "settings-panel"
        ].forEach(id=>{
            document.getElementById(id).classList.add("hidden");
        });
    },

    move(dt) {
        let dx=this.joystick.x;
        let dy=this.joystick.y;

        const magnitude=Math.hypot(dx,dy);

        if(magnitude<0.12) {
            this.player.stamina=Math.min(
                100,this.player.stamina+0.12*dt
            );
            return;
        }

        const sprint=this.sprinting && this.player.stamina>0;

        const speed=sprint?5:3;

        if(sprint) {
            this.player.stamina=Math.max(
                0,this.player.stamina-0.2*dt
            );
        } else {
            this.player.stamina=Math.min(
                100,this.player.stamina+0.08*dt
            );
        }

        dx=dx/Math.max(1,magnitude)*speed*dt;
        dy=dy/Math.max(1,magnitude)*speed*dt;

        if(!World.isSolid(this.player.x+dx,this.player.y,10))
            this.player.x+=dx;

        if(!World.isSolid(this.player.x,this.player.y+dy,10))
            this.player.y+=dy;

        if(Math.abs(dx)>Math.abs(dy))
            this.player.direction=dx>0?"right":"left";
        else
            this.player.direction=dy>0?"down":"up";
    },

    updateCamera() {
        const w=innerWidth;
        const h=innerHeight;

        this.camera.x=Math.max(
            0,Math.min(4000-w,this.player.x-w/2)
        );

        this.camera.y=Math.max(
            0,Math.min(4000-h,this.player.y-h/2)
        );
    },

    drawPlayer() {
        const x=this.player.x-this.camera.x;
        const y=this.player.y-this.camera.y;

        ctx.fillStyle="#0005";
        ctx.beginPath();
        ctx.ellipse(x,y+9,12,6,0,0,Math.PI*2);
        ctx.fill();

        ctx.fillStyle="#26344c";
        ctx.fillRect(x-9,y-7,18,17);

        ctx.fillStyle="#e5c39e";
        ctx.fillRect(x-7,y-25,14,17);

        ctx.fillStyle="#e4c68b";
        ctx.fillRect(x-8,y-30,16,7);

        ctx.fillStyle="#e9c49a";
        ctx.fillRect(x-7,y-37,14,13);

        ctx.fillStyle="#30251e";
        ctx.fillRect(x-8,y+10,6,8);
        ctx.fillRect(x+2,y+10,6,8);
    },

    findNPC() {
        this.nearbyNPC=null;

        for(const n of World.npcs) {
            const distance=Math.hypot(
                n.x-this.player.x,
                n.y-this.player.y
            );

            if(distance<65) {
                this.nearbyNPC=n;
                break;
            }
        }

        document.getElementById("interaction-message")
            .classList.toggle("hidden",!this.nearbyNPC);
    },

    interact() {
        if(this.paused || !this.nearbyNPC) return;

        this.dialogIndex=0;
        this.showDialog();
    },

    showDialog() {
        const n=this.nearbyNPC;

        document.getElementById("npc-name").textContent=n.name;
        document.getElementById("dialog-text").textContent=
            n.dialog[this.dialogIndex];

        document.getElementById("dialog-box")
            .classList.remove("hidden");

        this.paused=true;
    },

    nextDialog() {
        if(!this.nearbyNPC) return;

        this.dialogIndex++;

        if(this.dialogIndex>=this.nearbyNPC.dialog.length) {
            document.getElementById("dialog-box")
                .classList.add("hidden");

            this.paused=false;
            return;
        }

        this.showDialog();
    },

    renderInventory() {
        const container=document.getElementById("inventory-slots");

        container.innerHTML="";

        for(let i=0;i<20;i++) {
            const slot=document.createElement("div");
            slot.className="inventory-slot";
            slot.textContent=this.inventory[i]||"";
            container.appendChild(slot);
        }
    },

    toggleInventory() {
        if(!this.running) return;

        const panel=document.getElementById("inventory-panel");

        const opening=panel.classList.contains("hidden");

        panel.classList.toggle("hidden");

        this.paused=opening;
    },

    togglePause() {
        if(!this.running) return;

        this.paused=!this.paused;

        document.getElementById("pause-menu")
            .classList.toggle("hidden",!this.paused);
    },

    updateHUD() {
        document.getElementById("health-fill").style.width=
            this.player.health+"%";

        document.getElementById("stamina-fill").style.width=
            this.player.stamina+"%";

        document.getElementById("level-display").textContent=
            "LEVEL "+this.player.level;

        const village=World.isVillageArea(
            this.player.x,this.player.y
        );

        document.getElementById("location-display").textContent=
            village?"GREENHAVEN":"WILDERNESS";
    },

    drawMinimap() {
        mctx.clearRect(0,0,140,140);

        mctx.fillStyle="#477b39";
        mctx.fillRect(0,0,140,140);

        mctx.fillStyle="#28658d";
        mctx.fillRect(68,0,10,140);

        mctx.fillStyle="#a77b47";
        mctx.fillRect(65,62,16,5);

        const scale=140/4000;

        mctx.fillStyle="#d9b979";

        for(const h of World.houses) {
            mctx.fillRect(h.x*scale,h.y*scale,3,3);
        }

        mctx.fillStyle="white";

        mctx.beginPath();
        mctx.arc(
            this.player.x*scale,
            this.player.y*scale,
            3,0,Math.PI*2
        );
        mctx.fill();
    },

    render() {
        ctx.clearRect(0,0,innerWidth,innerHeight);

        this.updateCamera();

        ctx.save();
        ctx.translate(-this.camera.x,-this.camera.y);

        World.draw(ctx);

        this.drawPlayer();

        ctx.restore();

        this.drawMinimap();
        this.updateHUD();
        this.findNPC();
    },

    loop(time) {
        if(!this.running) return;

        const dt=this.lastTime
            ?Math.min((time-this.lastTime)/16.67,2):1;

        this.lastTime=time;

        if(!this.paused) {
            this.move(dt);
            this.render();
        }

        requestAnimationFrame(t=>this.loop(t));
    },

    save() {
        const data={
            player:this.player,
            inventory:this.inventory
        };

        try {
            localStorage.setItem(
                "eldoria-save",
                JSON.stringify(data)
            );

            alert("Game berhasil disimpan!");
        } catch(e) {
            alert("Penyimpanan gagal!");
        }
    },

    load() {
        try {
            const data=localStorage.getItem("eldoria-save");

            if(!data) return false;

            const save=JSON.parse(data);

            if(!save.player || !save.inventory) return false;

            const p=save.player;

            if(!Number.isFinite(p.x)||!Number.isFinite(p.y))
                return false;

            if(p.x<10||p.x>3990||p.y<10||p.y>3990)
                return false;

            if(World.isSolid(p.x,p.y,10))
                return false;

            this.player={...this.player,...p};
            this.inventory=save.inventory;

            this.renderInventory();

            return true;

        } catch(e) {
            return false;
        }
    },

    exit() {
        this.running=false;
        this.paused=false;
        this.joystick.x=0;
        this.joystick.y=0;
        this.sprinting=false;

        this.hidePanels();

        document.getElementById("game-screen")
            .classList.add("hidden");

        document.getElementById("main-menu")
            .classList.remove("hidden");
    }
};

Game.init();
              
