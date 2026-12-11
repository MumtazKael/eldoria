/* =====================================================
   ELDORIA MOBILE RPG
   GAME ENGINE VERSION 2.0
   CHARACTER - NPC - QUEST - INVENTORY - SAVE
===================================================== */


/* =====================================================
   01. CANVAS CONFIGURATION
===================================================== */

const canvas = document.getElementById("world-canvas");
const ctx = canvas.getContext("2d");

const mini = document.getElementById("minimap");
const mctx = mini.getContext("2d");

const Game = {

    running: false,
    paused: false,

    lastTime: 0,
    elapsed: 0,

    /* =================================================
       02. PLAYER DATA
    ================================================= */

    player: {
        name: "Yafie",

        x: 1600,
        y: 1300,

        health: 100,
        stamina: 100,

        level: 1,
        exp: 0,

        speed: 3,

        direction: "down",

        moving: false
    },

    camera: {
        x: 0,
        y: 0
    },

    joystick: {
        x: 0,
        y: 0
    },

    sprinting: false,

    /* =================================================
       03. INVENTORY
    ================================================= */

    inventory: [
        "Apple",
        "Stone"
    ],

    /* =================================================
       04. QUEST SYSTEM
    ================================================= */

    quest: {
        id: "missing_supplies",

        status: "not_started",

        name: "The Missing Supplies",

        description: "Find 3 pieces of wood.",

        woodCollected: 0,

        woodRequired: 3,

        rewardEXP: 50
    },

    /* =================================================
       05. NPC SYSTEM
    ================================================= */

    nearbyNPC: null,

    nearbyWood: null,

    dialogLines: [],

    dialogIndex: 0,

    dialogCallback: null,


    /* =================================================
       06. INITIALIZATION
    ================================================= */

    init() {

        this.resize();

        window.addEventListener("resize", () => {
            this.resize();
        });

        this.setupJoystick();

        this.setupMobileButtons();

        this.setupInterface();

        this.renderInventory();

        this.updateQuestHUD();
    },


    /* =================================================
       07. RESOLUTION
    ================================================= */

    resize() {

        const dpr = Math.min(
            window.devicePixelRatio || 1,
            2
        );

        canvas.width = Math.floor(innerWidth * dpr);
        canvas.height = Math.floor(innerHeight * dpr);

        canvas.style.width = innerWidth + "px";
        canvas.style.height = innerHeight + "px";

        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    },


    /* =================================================
       08. MOBILE JOYSTICK
    ================================================= */

    setupJoystick() {

        const zone = document.getElementById("joystick-zone");

        const knob = document.getElementById("joystick-knob");

        let pointer = null;

        const update = (e) => {

            if (pointer !== e.pointerId) return;

            const rect = zone.getBoundingClientRect();

            const centerX = rect.left + rect.width / 2;
            const centerY = rect.top + rect.height / 2;

            let dx = e.clientX - centerX;
            let dy = e.clientY - centerY;

            const max = 42;

            const distance = Math.hypot(dx, dy);

            if (distance > max) {
                dx = dx / distance * max;
                dy = dy / distance * max;
            }

            this.joystick.x = dx / max;
            this.joystick.y = dy / max;

            knob.style.transform =
                `translate(${dx}px, ${dy}px)`;
        };

        const reset = (e) => {

            if (pointer !== e.pointerId) return;

            pointer = null;

            this.joystick.x = 0;
            this.joystick.y = 0;

            knob.style.transform = "translate(0px,0px)";
        };

        zone.addEventListener("pointerdown", e => {

            e.preventDefault();

            if (pointer !== null) return;

            pointer = e.pointerId;

            zone.setPointerCapture(pointer);

            update(e);
        });

        zone.addEventListener("pointermove", update);

        zone.addEventListener("pointerup", reset);

        zone.addEventListener("pointercancel", reset);
    },


    /* =================================================
       09. MOBILE BUTTONS
    ================================================= */

    setupMobileButtons() {

        const sprint = document.getElementById("sprint-button");

        sprint.addEventListener("pointerdown", e => {
            e.preventDefault();
            this.sprinting = true;
        });

        ["pointerup", "pointercancel", "pointerleave"].forEach(event => {

            sprint.addEventListener(event, () => {
                this.sprinting = false;
            });

        });

        document.getElementById("interact-button")
            .addEventListener("pointerdown", e => {

                e.preventDefault();

                this.interact();

            });

        document.getElementById("inventory-button")
            .addEventListener("pointerdown", e => {

                e.preventDefault();

                this.toggleInventory();

            });
    },


    /* =================================================
       10. INTERFACE BUTTONS
    ================================================= */

    setupInterface() {

        document.getElementById("close-inventory")
            .onclick = () => this.toggleInventory();

        document.getElementById("pause-button")
            .onclick = () => this.togglePause();

        document.getElementById("resume-game")
            .onclick = () => this.togglePause();

        document.getElementById("save-game")
            .onclick = () => this.save();

        document.getElementById("exit-game")
            .onclick = () => this.exit();

        document.getElementById("dialog-next")
            .onclick = () => this.nextDialog();
    },


    /* =================================================
       11. START GAME
    ================================================= */

    start() {

        this.running = true;

        this.paused = false;

        this.lastTime = 0;

        this.hidePanels();

        requestAnimationFrame(t => this.loop(t));
    },


    hidePanels() {

        [
            "pause-menu",
            "inventory-panel",
            "dialog-box",
            "settings-panel"
        ].forEach(id => {

            document.getElementById(id)
                .classList.add("hidden");

        });
    },


    /* =================================================
       12. PLAYER MOVEMENT
    ================================================= */

    move(dt) {

        let dx = this.joystick.x;

        let dy = this.joystick.y;

        const magnitude = Math.hypot(dx, dy);

        this.player.moving = magnitude > 0.12;

        if (!this.player.moving) {

            this.player.stamina = Math.min(
                100,
                this.player.stamina + 0.12 * dt
            );

            return;
        }

        const sprint =
            this.sprinting && this.player.stamina > 0;

        const speed = sprint ? 5 : 3;

        if (sprint) {

            this.player.stamina = Math.max(
                0,
                this.player.stamina - 0.2 * dt
            );

        } else {

            this.player.stamina = Math.min(
                100,
                this.player.stamina + 0.08 * dt
            );
        }

        dx = dx / Math.max(1, magnitude) * speed * dt;

        dy = dy / Math.max(1, magnitude) * speed * dt;


        // COLLISION X

        if (!World.isSolid(
            this.player.x + dx,
            this.player.y,
            10
        )) {

            this.player.x += dx;
        }


        // COLLISION Y

        if (!World.isSolid(
            this.player.x,
            this.player.y + dy,
            10
        )) {

            this.player.y += dy;
        }


        // CHARACTER DIRECTION

        if (Math.abs(dx) > Math.abs(dy)) {

            this.player.direction =
                dx > 0 ? "right" : "left";

        } else {

            this.player.direction =
                dy > 0 ? "down" : "up";
        }
    },


    /* =================================================
       13. CAMERA
    ================================================= */

    updateCamera() {

        const w = innerWidth;

        const h = innerHeight;

        this.camera.x = Math.max(
            0,
            Math.min(4000 - w, this.player.x - w / 2)
        );

        this.camera.y = Math.max(
            0,
            Math.min(4000 - h, this.player.y - h / 2)
        );
    },


    /* =================================================
       14. YAFIE CHARACTER SPRITE
    ================================================= */

    drawPlayer() {

        const x = this.player.x;

        const y = this.player.y;

        const walk = this.player.moving
            ? Math.sin(this.elapsed * 0.018) * 3
            : 0;

        const dir = this.player.direction;

        ctx.save();

        ctx.translate(x, y);

        // SHADOW

        ctx.fillStyle = "rgba(0,0,0,.3)";

        ctx.beginPath();

        ctx.ellipse(0, 8, 13, 6, 0, 0, Math.PI * 2);

        ctx.fill();


        // LEGS

        ctx.fillStyle = "#302c35";

        ctx.fillRect(-8, 7 + walk, 7, 12);

        ctx.fillRect(2, 7 - walk, 7, 12);


        // SHOES

        ctx.fillStyle = "#60452f";

        ctx.fillRect(-9, 17 + walk, 8, 5);

        ctx.fillRect(2, 17 - walk, 8, 5);


        // BODY / COAT

        ctx.fillStyle = "#253f68";

        ctx.fillRect(-11, -13, 22, 23);

        // COAT DETAIL

        ctx.fillStyle = "#c4a76b";

        ctx.fillRect(-2, -12, 4, 21);


        // ARMS

        ctx.fillStyle = "#dcb68e";

        ctx.fillRect(-15, -10 + walk, 5, 15);

        ctx.fillRect(10, -10 - walk, 5, 15);


        // NECK

        ctx.fillStyle = "#e4bc96";

        ctx.fillRect(-4, -21, 8, 8);


        // FACE

        ctx.fillStyle = "#f0c9a3";

        ctx.fillRect(-9, -34, 18, 17);


        // HAIR

        ctx.fillStyle = "#d8b96e";

        ctx.fillRect(-10, -37, 20, 7);

        ctx.fillRect(-10, -32, 4, 8);

        ctx.fillRect(6, -32, 4, 8);


        // EYES

        ctx.fillStyle = "#30271e";

        if (dir === "down") {

            ctx.fillRect(-5, -27, 3, 3);

            ctx.fillRect(3, -27, 3, 3);

        } else if (dir === "left") {

            ctx.fillRect(-6, -27, 3, 3);

        } else if (dir === "right") {

            ctx.fillRect(3, -27, 3, 3);
        }


        // CHARACTER OUTLINE

        ctx.strokeStyle = "#30261f";

        ctx.lineWidth = 1;

        ctx.strokeRect(-11, -13, 22, 23);


        ctx.restore();


        // PLAYER NAME

        ctx.fillStyle = "#fff0c5";

        ctx.font = "12px Georgia";

        ctx.textAlign = "center";

        ctx.fillText(
            "YAFIE",
            x,
            y - 48
        );
    },


    /* =================================================
       15. FIND NEARBY OBJECTS
    ================================================= */

    findNearbyObjects() {

        this.nearbyNPC = null;

        this.nearbyWood = null;

        let nearestNPC = Infinity;

        let nearestWood = Infinity;


        // NPC DETECTION

        for (const npc of World.npcs) {

            const distance = Math.hypot(
                npc.x - this.player.x,
                npc.y - this.player.y
            );

            if (distance < 70 && distance < nearestNPC) {

                nearestNPC = distance;

                this.nearbyNPC = npc;
            }
        }


        // WOOD DETECTION

        if (this.quest.status === "active") {

            for (const wood of World.woodItems) {

                if (wood.collected) continue;

                const distance = Math.hypot(
                    wood.x - this.player.x,
                    wood.y - this.player.y
                );

                if (distance < 55 && distance < nearestWood) {

                    nearestWood = distance;

                    this.nearbyWood = wood;
                }
            }
        }


        const message =
            document.getElementById("interaction-message");

        const button =
            document.getElementById("interact-button");

        const canInteract =
            this.nearbyNPC || this.nearbyWood;

        message.classList.toggle("hidden", !canInteract);

        if (this.nearbyNPC) {

            message.textContent =
                "TAP E TO TALK";

            button.textContent = "TALK";

        } else if (this.nearbyWood) {

            message.textContent =
                "TAP E TO COLLECT WOOD";

            button.textContent = "TAKE";

        } else {

            button.textContent = "E";
        }
    },


    /* =================================================
       16. INTERACTION SYSTEM
    ================================================= */

    interact() {

        if (this.paused || !this.running) return;

        if (this.nearbyNPC) {

            this.talkToNPC(this.nearbyNPC);

            return;
        }

        if (this.nearbyWood) {

            this.collectWood(this.nearbyWood);

        }
    },


    /* =================================================
       17. COLLECT WOOD
    ================================================= */

    collectWood(wood) {

        if (wood.collected) return;

        if (this.quest.status !== "active") return;

        wood.collected = true;

        this.quest.woodCollected++;

        this.inventory.push("Wood");

        this.renderInventory();

        this.updateQuestHUD();

        this.showTemporaryMessage(
            "WOOD COLLECTED!"
        );
    },


    /* =================================================
       18. NPC DIALOG SYSTEM
    ================================================= */

    talkToNPC(npc) {

        if (this.paused) return;

        let lines = [];

        let callback = null;


        // ELDER THOMAS QUEST

        if (npc.name === "Elder Thomas") {

            if (this.quest.status === "not_started") {

                lines = [
                    "Ah, traveler! Welcome to Greenhaven.",
                    "I have a small problem that needs your help.",
                    "Our village is running out of wood supplies.",
                    "Could you find 3 pieces of wood for us?",
                    "You can find them scattered throughout the world.",
                    "Please return to me when you have collected them."
                ];

                callback = () => {

                    this.quest.status = "active";

                    this.updateQuestHUD();

                    this.showTemporaryMessage(
                        "QUEST STARTED!"
                    );
                };

            } else if (this.quest.status === "active") {

                if (
                    this.quest.woodCollected >=
                    this.quest.woodRequired
                ) {

                    lines = [
                        "Wonderful! You found all the wood!",
                        "These supplies will help our village greatly.",
                        "Thank you, Yafie. You have my gratitude.",
                        "Please accept this reward for your kindness."
                    ];

                    callback = () => {

                        this.completeQuest();

                    };

                } else {

                    const remaining =
                        this.quest.woodRequired -
                        this.quest.woodCollected;

                    lines = [
                        "How is your search going, Yafie?",
                        "We still need " + remaining + " more pieces of wood.",
                        "Search around the forest and countryside."
                    ];
                }

            } else {

                lines = [
                    "Thank you again for helping Greenhaven.",
                    "You are always welcome in our village."
                ];
            }

        } else {

            lines = npc.dialog || [
                "Hello, traveler!"
            ];
        }


        this.openDialog(npc.name, lines, callback);
    },


    /* =================================================
       19. OPEN DIALOG
    ================================================= */

    openDialog(name, lines, callback = null) {

        this.dialogLines = lines;

        this.dialogIndex = 0;

        this.dialogCallback = callback;

        this.paused = true;

        document.getElementById("npc-name").textContent =
            name;

        document.getElementById("dialog-box")
            .classList.remove("hidden");

        this.updateDialogText();
    },


    updateDialogText() {

        document.getElementById("dialog-text").textContent =
            this.dialogLines[this.dialogIndex];

    },


    /* =================================================
       20. NEXT DIALOG
    ================================================= */

    nextDialog() {

        this.dialogIndex++;

        if (this.dialogIndex >= this.dialogLines.length) {

            document.getElementById("dialog-box")
                .classList.add("hidden");

            this.paused = false;

            const callback = this.dialogCallback;

            this.dialogCallback = null;

            if (callback) callback();

            return;
        }

        this.updateDialogText();
    },


    /* =================================================
       21. COMPLETE QUEST
    ================================================= */

    completeQuest() {

        this.quest.status = "completed";

        this.player.exp += this.quest.rewardEXP;

        this.checkLevelUp();

        this.updateQuestHUD();

        this.showTemporaryMessage(
            "QUEST COMPLETED! +50 EXP"
        );
    },


    /* =================================================
       22. LEVEL SYSTEM
    ================================================= */

    checkLevelUp() {

        const requiredEXP = this.player.level * 100;

        if (this.player.exp >= requiredEXP) {

            this.player.exp -= requiredEXP;

            this.player.level++;

            this.showTemporaryMessage(
                "LEVEL UP! LEVEL " + this.player.level
            );

            this.checkLevelUp();
        }
    },


    /* =================================================
       23. QUEST HUD
    ================================================= */

    updateQuestHUD() {

        const element =
            document.getElementById("quest-name");

        if (this.quest.status === "not_started") {

            element.textContent =
                "Talk to Elder Thomas";

        } else if (this.quest.status === "active") {

            element.textContent =
                "Collect Wood: " +
                this.quest.woodCollected +
                "/" +
                this.quest.woodRequired;

        } else {

            element.textContent =
                "The Missing Supplies - COMPLETED";
        }
    },


    /* =================================================
       24. INVENTORY
    ================================================= */

    renderInventory() {

        const container =
            document.getElementById("inventory-slots");

        container.innerHTML = "";

        for (let i = 0; i < 20; i++) {

            const slot = document.cre
