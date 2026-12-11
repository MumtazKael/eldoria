/* =====================================================
   ELDORIA MOBILE - MENU SYSTEM V2
===================================================== */

const Menu = {

    settingsFromPause: false,

    init() {

        const $ = id => document.getElementById(id);


        // NEW GAME

        $("new-game").onclick = () => {

            Game.newGame();

            $("main-menu").classList.add("hidden");

            $("game-screen").classList.remove("hidden");

            Game.start();
        };


        // CONTINUE

        $("continue-game").onclick = () => {

            if (!Game.load()) {

                alert("No valid save game found!");

                return;
            }

            $("main-menu").classList.add("hidden");

            $("game-screen").classList.remove("hidden");

            Game.start();
        };


        // SETTINGS

        $("settings-button").onclick = () => {

            this.settingsFromPause = false;

            $("settings-panel").classList.remove("hidden");
        };


        $("pause-settings").onclick = () => {

            this.settingsFromPause = true;

            $("pause-menu").classList.add("hidden");

            $("settings-panel").classList.remove("hidden");
        };


        $("close-settings").onclick = () => {

            $("settings-panel").classList.add("hidden");

            if (this.settingsFromPause) {

                $("pause-menu").classList.remove("hidden");
            }
        };


        // CREDITS

        $("credits-button").onclick = () => {

            $("credits-panel").classList.remove("hidden");
        };


        $("close-credits").onclick = () => {

            $("credits-panel").classList.add("hidden");
        };


        // VOLUME SETTINGS

        $("music-volume").oninput = e => {

            localStorage.setItem(
                "eldoria-music",
                e.target.value
            );
        };


        $("sound-volume").oninput = e => {

            localStorage.setItem(
                "eldoria-sound",
                e.target.value
            );
        };


        // LOAD SETTINGS

        $("music-volume").value =
            localStorage.getItem("eldoria-music") || 70;

        $("sound-volume").value =
            localStorage.getItem("eldoria-sound") || 80;


        // CONTINUE BUTTON

        $("continue-game").disabled =
            !localStorage.getItem("eldoria-save");

    }

};


Menu.init();
