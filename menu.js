
/* =========================================
   ELDORIA MOBILE - MENU SYSTEM
========================================= */

const Menu = {

    settingsFromPause:false,

    init() {
        const $=id=>document.getElementById(id);

        // NEW GAME
        $("new-game").onclick=()=>{

            Game.player={
                x:1600,
                y:1300,
                health:100,
                stamina:100,
                level:1,
                speed:3,
                direction:"down"
            };

            Game.inventory=["Wood","Stone","Apple"];

            $("main-menu").classList.add("hidden");
            $("game-screen").classList.remove("hidden");

            Game.renderInventory();
            Game.start();
        };

        // CONTINUE
        $("continue-game").onclick=()=>{

            if(!Game.load()) {
                alert("Save game tidak ditemukan atau rusak!");
                return;
            }

            $("main-menu").classList.add("hidden");
            $("game-screen").classList.remove("hidden");

            Game.start();
        };

        // SETTINGS FROM MAIN MENU
        $("settings-button").onclick=()=>{
            this.settingsFromPause=false;
            $("settings-panel").classList.remove("hidden");
        };

        // SETTINGS FROM PAUSE
        $("pause-settings").onclick=()=>{
            this.settingsFromPause=true;

            $("pause-menu").classList.add("hidden");
            $("settings-panel").classList.remove("hidden");
        };

        // CLOSE SETTINGS
        $("close-settings").onclick=()=>{

            $("settings-panel").classList.add("hidden");

            if(this.settingsFromPause) {
                $("pause-menu").classList.remove("hidden");
            }
        };

        // CREDITS
        $("credits-button").onclick=()=>{
            $("credits-panel").classList.remove("hidden");
        };

        $("close-credits").onclick=()=>{
            $("credits-panel").classList.add("hidden");
        };

        // VOLUME
        $("music-volume").oninput=e=>{
            localStorage.setItem("eldoria-music",e.target.value);
        };

        $("sound-volume").oninput=e=>{
            localStorage.setItem("eldoria-sound",e.target.value);
        };

        // LOAD SAVED VOLUME
        $("music-volume").value=
            localStorage.getItem("eldoria-music")||70;

        $("sound-volume").value=
            localStorage.getItem("eldoria-sound")||80;

        // CONTINUE BUTTON STATUS
        $("continue-game").disabled=
            !localStorage.getItem("eldoria-save");
    }
};

Menu.init();
