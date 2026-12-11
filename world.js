
/* =========================================
   ELDORIA MOBILE - WORLD GENERATION
========================================= */

const WORLD_CONFIG = {
    width: 4000,
    height: 4000,
    seed: 12345,
    treeCount: 230,
    villageName: "GREENHAVEN"
};

const World = {

    trees: [],
    houses: [],
    rocks: [],
    flowers: [],
    npcs: [],

    river: {
        x: 1950,
        width: 260
    },

    bridge: {
        x: 1900,
        y: 1800,
        width: 360,
        height: 100
    },

    seed: WORLD_CONFIG.seed,

    random() {
        this.seed = (this.seed * 16807) % 2147483647;
        return (this.seed - 1) / 2147483646;
    },

    init() {
        this.generateTrees();
        this.generateHouses();
        this.generateRocks();
        this.generateFlowers();
        this.generateNPCs();
    },

    generateTrees() {
        for (let i = 0; i < WORLD_CONFIG.treeCount; i++) {
            const x = this.random() * 4000;
            const y = this.random() * 4000;

            if (this.isVillageArea(x,y)) continue;
            if (this.isRiverArea(x,y)) continue;

            this.trees.push({
                x, y,
                size: 22 + this.random() * 15,
                type: Math.floor(this.random() * 4)
            });
        }
    },

    generateHouses() {
        const positions = [
            [1450,1450],
            [1650,1450],
            [1250,1650],
            [1500,1800],
            [1700,1800],
            [1350,1950]
        ];

        positions.forEach((p,i) => {
            this.houses.push({
                x:p[0],
                y:p[1],
                w:125,
                h:100,
                name:"House "+(i+1),
                color:["#a66b42","#81553c","#b68a56"][i%3]
            });
        });
    },

    generateRocks() {
        for(let i=0;i<100;i++) {
            const x=this.random()*4000;
            const y=this.random()*4000;

            if(this.isRiverArea(x,y)) continue;
            if(this.isVillageArea(x,y)) continue;

            this.rocks.push({x,y});
        }
    },

    generateFlowers() {
        for(let i=0;i<250;i++) {
            const x=this.random()*4000;
            const y=this.random()*4000;

            if(this.isRiverArea(x,y)) continue;

            this.flowers.push({
                x,y,
                color:["#f2cf62","#e88fa5","#ffffff"][Math.floor(this.random()*3)]
            });
        }
    },

    generateNPCs() {
        this.npcs = [
            {
                name:"Elder Thomas",
                x:1580,
                y:1740,
                color:"#b59a70",
                dialog:[
                    "Welcome to Greenhaven, young traveler.",
                    "This village has existed for generations.",
                    "The forest holds many secrets.",
                    "Be careful when crossing the river."
                ]
            },
            {
                name:"Elena",
                x:1400,
                y:1750,
                color:"#bd728e",
                dialog:[
                    "Hello! My name is Elena.",
                    "Have you explored the forest?",
                    "There are beautiful places beyond this village."
                ]
            },
            {
                name:"Robert",
                x:1770,
                y:1570,
                color:"#777e9c",
                dialog:[
                    "I'm Robert, the blacksmith.",
                    "I create tools and weapons for travelers.",
                    "Perhaps one day I will make a legendary sword."
                ]
            },
            {
                name:"Merchant",
                x:1370,
                y:1900,
                color:"#b88a43",
                dialog:[
                    "Welcome to my shop!",
                    "Travelers always need supplies.",
                    "Come back when you have something to trade."
                ]
            }
        ];
    },

    isVillageArea(x,y) {
        return x>1150 && x<1900 &&
               y>1300 && y<2100;
    },

    isRiverArea(x,y) {
        return x>this.river.x && 
               x<this.river.x+this.river.width;
    },

    isBridge(x,y) {
        const b=this.bridge;

        return x>b.x && x<b.x+b.width &&
               y>b.y && y<b.y+b.height;
    },

    isSolid(x,y,r=10) {

        if(x<r || y<r ||
           x>4000-r || y>4000-r) return true;

        if(this.isRiverArea(x,y) && !this.isBridge(x,y))
            return true;

        for(const t of this.trees) {
            if(Math.hypot(x-t.x,y-t.y)<t.size*.65+r)
                return true;
        }

        for(const h of this.houses) {
            if(x>h.x-r && x<h.x+h.w+r &&
               y>h.y-r && y<h.y+h.h+r)
                return true;
        }

        for(const rock of this.rocks) {
            if(Math.hypot(x-rock.x,y-rock.y)<16+r)
                return true;
        }

        return false;
    },

    draw(ctx) {
        ctx.fillStyle="#477b39";
        ctx.fillRect(0,0,4000,4000);

        this.drawGround(ctx);
        this.drawRiver(ctx);
        this.drawFlowers(ctx);
        this.drawBridge(ctx);
        this.drawRocks(ctx);
        this.drawHouses(ctx);
        this.drawTrees(ctx);
        this.drawNPCs(ctx);
    },

    drawGround(ctx) {
        ctx.fillStyle="rgba(24,65,24,.12)";

        for(let x=0;x<4000;x+=64) {
            for(let y=0;y<4000;y+=64) {
                ctx.fillRect(x,y,32,32);
            }
        }
    },

    drawRiver(ctx) {
        ctx.fillStyle="#285f88";
        ctx.fillRect(this.river.x,0,this.river.width,4000);

        ctx.fillStyle="#3983aa";

        for(let y=0;y<4000;y+=90) {
            ctx.fillRect(this.river.x+30,y,80,4);
            ctx.fillRect(this.river.x+150,y+35,60,3);
        }

        ctx.fillStyle="#91b8a0";
        ctx.fillRect(this.river.x-5,0,5,4000);
        ctx.fillRect(this.river.x+this.river.width,0,5,4000);
    },

    drawBridge(ctx) {
        const b=this.bridge;

        ctx.fillStyle="#51321d";
        ctx.fillRect(b.x,b.y,b.width,b.height);

        ctx.fillStyle="#9c7040";

        for(let x=b.x;x<b.x+b.width;x+=20) {
            ctx.fillRect(x,b.y+5,16,b.height-10);
        }

        ctx.strokeStyle="#d2a76b";
        ctx.lineWidth=5;
        ctx.strokeRect(b.x,b.y,b.width,b.height);

        ctx.fillStyle="#63452a";
        ctx.fillRect(b.x,b.y-8,b.width,8);
        ctx.fillRect(b.x,b.y+b.height,b.width,8);
    },

    drawHouses(ctx) {
        for(const h of this.houses) {

            ctx.fillStyle="rgba(0,0,0,.22)";
            ctx.fillRect(h.x+8,h.y+12,h.w,h.h);

            ctx.fillStyle="#c4a17a";
            ctx.fillRect(h.x,h.y+30,h.w,h.h-30);

            ctx.fillStyle=h.color;

            ctx.beginPath();
            ctx.moveTo(h.x-12,h.y+35);
            ctx.lineTo(h.x+h.w/2,h.y-30);
            ctx.lineTo(h.x+h.w+12,h.y+35);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle="#523522";
            ctx.fillRect(h.x+h.w/2-10,h.y+h.h-38,20,38);

            ctx.fillStyle="#87b4c2";
            ctx.fillRect(h.x+15,h.y+48,22,20);
            ctx.fillRect(h.x+h.w-37,h.y+48,22,20);
        }
    },

    drawTrees(ctx) {
        for(const t of this.trees) {

            ctx.fillStyle="#573a25";
            ctx.fillRect(t.x-6,t.y,12,22);

            const colors=[
                "#24542a",
                "#30682f",
                "#397a35",
                "#1d4826"
            ];

            ctx.fillStyle=colors[t.type];

            ctx.beginPath();
            ctx.arc(t.x,t.y-9,t.size,0,Math.PI*2);
            ctx.fill();

            ctx.fillStyle="rgba(155,205,110,.18)";

            ctx.beginPath();
            ctx.arc(t.x-8,t.y-17,t.size*.45,0,Math.PI*2);
            ctx.fill();
        }
    },

    drawRocks(ctx) {
        for(const r of this.rocks) {
            ctx.fillStyle="#777d72";
            ctx.beginPath();
            ctx.arc(r.x,r.y,12,0,Math.PI*2);
            ctx.fill();
        }
    },

    drawFlowers(ctx) {
        for(const f of this.flowers) {
            ctx.fillStyle=f.color;
            ctx.fillRect(f.x,f.y,4,4);
        }
    },

    drawNPCs(ctx) {
        for(const n of this.npcs) {

            ctx.fillStyle="#302820";
            ctx.fillRect(n.x-8,n.y-5,16,22);

            ctx.fillStyle=n.color;
            ctx.fillRect(n.x-10,n.y-12,20,17);

            ctx.fillStyle="#e5b98e";
            ctx.fillRect(n.x-7,n.y-27,14,14);

            ctx.fillStyle="#e5d19a";
            ctx.font="12px Georgia";
            ctx.textAlign="center";
            ctx.fillText(n.name,n.x,n.y-35);
        }
    }
};

World.init();
          
