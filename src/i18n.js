/* ============================================================================
 * Creed of the Canopy: Babuino — Internationalization (EN / CA / ES)
 * Exports BC.I18N onto window.BC (IIFE with _i18n helper prefix)
 * Zero external dependencies · Zero emojis
 * ============================================================================ */
(function (global) {
  'use strict';

  var BC = (global.BC = global.BC || {});
  var _i18nStorageKey = 'babuino_creed_lang';
  var _i18nSupported = ['en', 'ca', 'es'];
  var _i18nLangLabels = { en: 'EN', ca: 'CA', es: 'ES' };
  var _i18nLangNames = { en: 'English', ca: 'Catal\u00e0', es: 'Espa\u00f1ol' };
  var _i18nListeners = [];

  var _i18nDict = {
    en: {
      'app.pageTitle': 'Creed of the Canopy: Babuino',
      'app.canvasLabel': 'Creed of the Canopy: Babuino',
      'lang.ariaGroup': 'Select language',
      'lang.en': 'English',
      'lang.ca': 'Catal\u00e0',
      'lang.es': 'Espa\u00f1ol',

      'title.screenAria': 'Title Screen',
      'title.heading': 'CREED OF THE CANOPY',
      'title.subtitle': 'BABUINO \u00b7 ANIMUS SEQUENCE',
      'title.selectSeqAria': 'Select Sequence',
      'title.seqPrefix': 'SEQUENCE {roman}',
      'title.showcaseKicker': '8-MOVE ASSASSIN PARKOUR REPERTOIRE',
      'title.startBtn': 'ENTER THE ANIMUS',
      'title.installBtn': 'INSTALL APP',
      'title.portraitTip': 'Tip: Rotate to landscape for panoramic handheld view',

      'hud.sync': 'SYNC',
      'hud.syncAria': 'Animus Sync {health} of {max}',
      'hud.feathersTitle': 'Golden Eagle Feathers',
      'hud.movesCount': '{count}/{total} MOVES',
      'hud.flowScore': 'FLOW SCORE',
      'hud.comboSub': 'SYNC',
      'hud.fullscreenAria': 'Toggle Fullscreen',
      'hud.eagleAria': 'Toggle Eagle Vision (E)',
      'hud.muteAria': 'Toggle Audio Mute (M)',
      'hud.pauseAria': 'Open Animus Codex and Pause (P)',
      'hud.joystickAria': 'Movement Joystick',
      'hud.actionsAria': 'Primary Action Controls',
      'hud.movesAria': 'Parkour Moves',
      'hud.moveKeyAria': '{name} (Key {key})',
      'hud.btnSync': 'SYNC',
      'hud.btnSyncAria': 'Synchronize Viewpoint',
      'hud.btnVault': 'VAULT',
      'hud.btnVaultAria': 'Smart Vault',
      'hud.btnJump': 'JUMP',
      'hud.btnJumpAria': 'Jump',

      'prompt.vaultReady': 'Vault Ready: [4] Kong \u00b7 [8] Thief \u00b7 [5] Reverse',
      'prompt.syncViewpoint': 'Press [F] to Synchronize \u00b7 Leap of Faith',
      'prompt.leapReady': 'Synchronized \u00b7 Dive Forward for Leap of Faith',

      'world.leapPrompt': 'LEAP OF FAITH  \u2192  [SPACE]',
      'world.syncPrompt': '[F] SYNCHRONIZE VIEWPOINT',
      'world.vaultDefault': 'KONG / THIEF / REV',
      'world.vaultPreferred': '{move}  \u2022  SHIFT',

      'controls.run': 'Run',
      'controls.jumpWallKick': 'Jump & Wall-Kick',
      'controls.jump': 'Jump',
      'controls.parkourMoves': 'Parkour Moves',
      'controls.smartVault': 'Smart Vault',
      'controls.eagleVision': 'Eagle Vision',
      'controls.synchronize': 'Synchronize',
      'controls.mute': 'Mute',
      'controls.restart': 'Restart',

      'pause.heading': 'ANIMUS CODEX',
      'pause.sub': 'MEMORY PAUSED \u00b7 {sequence}',
      'pause.switchLabel': 'Switch Sequence:',
      'pause.resumeBtn': 'RESUME MEMORY',
      'pause.restartBtn': 'RESTART SEQUENCE',
      'pause.titleBtn': 'TITLE SCREEN',

      'victory.heading': 'SEQUENCE SYNCHRONIZED',
      'victory.syncGrade': 'SYNC GRADE',
      'victory.syncGradeAria': 'Sync Grade',
      'victory.flowScore': 'FLOW SCORE',
      'victory.maxCombo': 'MAX COMBO',
      'victory.feathers': 'FEATHERS',
      'victory.parkourMastery': 'PARKOUR MASTERY',
      'victory.masteryGridKicker': '8-MOVE PARKOUR MASTERY GRID',
      'victory.mastered': 'MASTERED',
      'victory.unperformed': 'UNPERFORMED',
      'victory.nextSeqBtn': 'NEXT SEQUENCE',
      'victory.replayBtn': 'REPLAY SEQUENCE',
      'victory.titleBtn': 'TITLE SCREEN',

      'rotate.dialogAria': 'Rotate Device to Landscape',
      'rotate.kicker': 'ANIMUS HANDHELD VIEWPORT',
      'rotate.title': 'ROTATE TO LANDSCAPE',
      'rotate.desc': 'Turn your device sideways for panoramic canopy vision and dual-thumb parkour controls.',
      'rotate.dismissBtn': 'PLAY IN PORTRAIT ANYWAY',

      'callout.levelDefaultTitle': 'SEQUENCE {num}',
      'callout.levelDefaultSub': 'Master all 8 parkour moves & reach the Eagle Viewpoint',
      'callout.perfectVault': '{move} \u00b7 PERFECT VAULT',
      'callout.relicTitle': 'ANIMUS FEATHER COLLECTED',
      'callout.relicSubCount': 'Relic {collected} / {total} \u00b7 +250 SYNC',
      'callout.relicSubFallback': 'Golden Eagle Feather \u00b7 +250 SYNC',
      'callout.checkpointTitle': 'MEMORY CHECKPOINT',
      'callout.checkpointSub': 'Animus synchronization anchored',
      'callout.eagleOnTitle': 'EAGLE VISION ACTIVE',
      'callout.eagleOnSub': 'Vaults in gold \u00b7 Ledges in cyan \u00b7 Threats in crimson',
      'callout.eagleOffTitle': 'EAGLE VISION DISENGAGED',
      'callout.eagleOffSub': 'Returning to canopy spectrum',
      'callout.syncTitle': 'VIEWPOINT SYNCHRONIZED',
      'callout.syncSub': 'Leap off the Eagle Perch into the hay bed below!',
      'callout.leapTitle': 'LEAP OF FAITH',
      'callout.leapSub': 'Nothing is true \u00b7 Everything is permitted',
      'callout.desyncTitle': 'DESYNCHRONIZED',
      'callout.desyncSub': 'Restoring last memory anchor...',
      'callout.completeTitle': 'SEQUENCE SYNCHRONIZED',
      'callout.completeSubFallback': 'Memory Complete'
    },

    ca: {
      'app.pageTitle': 'El Credo del Dossel: Babuino',
      'app.canvasLabel': 'El Credo del Dossel: Babuino',
      'lang.ariaGroup': 'Seleccionar idioma',
      'lang.en': 'English',
      'lang.ca': 'Catal\u00e0',
      'lang.es': 'Espa\u00f1ol',

      'title.screenAria': 'Pantalla de t\u00edtol',
      'title.heading': 'EL CREDO DEL DOSSEL',
      'title.subtitle': 'BABUINO \u00b7 SEQ\u00dc\u00c8NCIA ANIMUS',
      'title.selectSeqAria': 'Seleccionar seq\u00fc\u00e8ncia',
      'title.seqPrefix': 'SEQ\u00dc\u00c8NCIA {roman}',
      'title.showcaseKicker': 'REPERTORI DE 8 MOVIMENTS DE PARKOUR ASSASS\u00cd',
      'title.startBtn': 'ENTRAR A L\'ANIMUS',
      'title.installBtn': 'INSTAL\u00b7LAR APP',
      'title.portraitTip': 'Consell: Gira a horitzontal per a una vista panor\u00e0mica',

      'hud.sync': 'SINC',
      'hud.syncAria': 'Sincronitzaci\u00f3 Animus {health} de {max}',
      'hud.feathersTitle': 'Plomes d\'\u00c0guila Daurada',
      'hud.movesCount': '{count}/{total} MOV.',
      'hud.flowScore': 'PUNTUACI\u00d3 FLOW',
      'hud.comboSub': 'SINC',
      'hud.fullscreenAria': 'Commutar pantalla completa',
      'hud.eagleAria': 'Activar Visi\u00f3 d\'\u00c0guila (E)',
      'hud.muteAria': 'Silenciar \u00e0udio (M)',
      'hud.pauseAria': 'Obrir C\u00f2dex Animus i Pausa (P)',
      'hud.joystickAria': 'Joystick de moviment',
      'hud.actionsAria': 'Controls d\'acci\u00f3 principals',
      'hud.movesAria': 'Moviments de Parkour',
      'hud.moveKeyAria': '{name} (Tecla {key})',
      'hud.btnSync': 'SINC',
      'hud.btnSyncAria': 'Sincronitzar Atalaia',
      'hud.btnVault': 'VAULT',
      'hud.btnVaultAria': 'Vault Intel\u00b7ligent',
      'hud.btnJump': 'SALT',
      'hud.btnJumpAria': 'Saltar',

      'prompt.vaultReady': 'Vault Llest: [4] Kong \u00b7 [8] Thief \u00b7 [5] Reverse',
      'prompt.syncViewpoint': 'Prem [F] per Sincronitzar \u00b7 Salt de Fe',
      'prompt.leapReady': 'Sincronitzat \u00b7 Llan\u00e7a\'t endavant pel Salt de Fe',

      'world.leapPrompt': 'SALT DE FE  \u2192  [ESPAI]',
      'world.syncPrompt': '[F] SINCRONITZAR ATALAIA',
      'world.vaultDefault': 'KONG / THIEF / REV',
      'world.vaultPreferred': '{move}  \u2022  SHIFT',

      'controls.run': 'C\u00f3rrer',
      'controls.jumpWallKick': 'Saltar i paret',
      'controls.jump': 'Saltar',
      'controls.parkourMoves': 'Moviments Parkour',
      'controls.smartVault': 'Vault Intel\u00b7ligent',
      'controls.eagleVision': 'Visi\u00f3 d\'\u00c0guila',
      'controls.synchronize': 'Sincronitzar',
      'controls.mute': 'Silenciar',
      'controls.restart': 'Reiniciar',

      'pause.heading': 'C\u00d2DEX DE L\'ANIMUS',
      'pause.sub': 'MEM\u00d2RIA EN PAUSA \u00b7 {sequence}',
      'pause.switchLabel': 'Canviar seq\u00fc\u00e8ncia:',
      'pause.resumeBtn': 'REPRENDRE MEM\u00d2RIA',
      'pause.restartBtn': 'REINICIAR SEQ\u00dc\u00c8NCIA',
      'pause.titleBtn': 'PANTALLA DE T\u00cdTOL',

      'victory.heading': 'SEQ\u00dc\u00c8NCIA SINCRONITZADA',
      'victory.syncGrade': 'GRAU DE SINC',
      'victory.syncGradeAria': 'Grau de sincronitzaci\u00f3',
      'victory.flowScore': 'PUNTUACI\u00d3 FLOW',
      'victory.maxCombo': 'COMBO M\u00c0XIM',
      'victory.feathers': 'PLOMES',
      'victory.parkourMastery': 'DOMINI PARKOUR',
      'victory.masteryGridKicker': 'GRAELLA DE DOMINI DELS 8 MOVIMENTS',
      'victory.mastered': 'DOMINAT',
      'victory.unperformed': 'PENDENT',
      'victory.nextSeqBtn': 'SEG\u00dcENT SEQ\u00dc\u00c8NCIA',
      'victory.replayBtn': 'REPETIR SEQ\u00dc\u00c8NCIA',
      'victory.titleBtn': 'PANTALLA DE T\u00cdTOL',

      'rotate.dialogAria': 'Gira el dispositiu a horitzontal',
      'rotate.kicker': 'VISOR PORT\u00c0TIL ANIMUS',
      'rotate.title': 'GIRA A HORITZONTAL',
      'rotate.desc': 'Gira el dispositiu de costat per a una visi\u00f3 panor\u00e0mica del dossel i controls de parkour a dos polzes.',
      'rotate.dismissBtn': 'JUGAR EN VERTICAL IGUALMENT',

      'callout.levelDefaultTitle': 'SEQ\u00dc\u00c8NCIA {num}',
      'callout.levelDefaultSub': 'Domina els 8 moviments de parkour i arriba a l\'Atalaia de l\'\u00c0guila',
      'callout.perfectVault': '{move} \u00b7 VAULT PERFECTE',
      'callout.relicTitle': 'PLOMA DE L\'ANIMUS RECOLLIDA',
      'callout.relicSubCount': 'Rel\u00edquia {collected} / {total} \u00b7 +250 SINC',
      'callout.relicSubFallback': 'Ploma d\'\u00c0guila Daurada \u00b7 +250 SINC',
      'callout.checkpointTitle': 'PUNT DE CONTROL DE MEM\u00d2RIA',
      'callout.checkpointSub': 'Sincronitzaci\u00f3 de l\'Animus ancorada',
      'callout.eagleOnTitle': 'VISI\u00d3 D\'\u00c0GUILA ACTIVA',
      'callout.eagleOnSub': 'Vaults en or \u00b7 Cornises en cian \u00b7 Amenaces en carmes\u00ed',
      'callout.eagleOffTitle': 'VISI\u00d3 D\'\u00c0GUILA DESACTIVADA',
      'callout.eagleOffSub': 'Tornant a l\'espectre del dossel',
      'callout.syncTitle': 'ATALAIA SINCRONITZADA',
      'callout.syncSub': 'Salta des de la perxa de l\'\u00e0guila cap al fenc de sota!',
      'callout.leapTitle': 'SALT DE FE',
      'callout.leapSub': 'Res \u00e9s veritat \u00b7 Tot est\u00e0 perm\u00e8s',
      'callout.desyncTitle': 'DESSINCRONITZAT',
      'callout.desyncSub': 'Restaurant l\'\u00faltim ancoratge de mem\u00f2ria...',
      'callout.completeTitle': 'SEQ\u00dc\u00c8NCIA SINCRONITZADA',
      'callout.completeSubFallback': 'Mem\u00f2ria completada'
    },

    es: {
      'app.pageTitle': 'El Credo del Dosel: Babuino',
      'app.canvasLabel': 'El Credo del Dosel: Babuino',
      'lang.ariaGroup': 'Seleccionar idioma',
      'lang.en': 'English',
      'lang.ca': 'Catal\u00e0',
      'lang.es': 'Espa\u00f1ol',

      'title.screenAria': 'Pantalla de t\u00edtulo',
      'title.heading': 'EL CREDO DEL DOSEL',
      'title.subtitle': 'BABUINO \u00b7 SECUENCIA ANIMUS',
      'title.selectSeqAria': 'Seleccionar secuencia',
      'title.seqPrefix': 'SECUENCIA {roman}',
      'title.showcaseKicker': 'REPERTORIO DE 8 MOVIMIENTOS DE PARKOUR ASESINO',
      'title.startBtn': 'ENTRAR EN EL ANIMUS',
      'title.installBtn': 'INSTALAR APP',
      'title.portraitTip': 'Consejo: Gira a horizontal para una vista panor\u00e1mica',

      'hud.sync': 'SINC',
      'hud.syncAria': 'Sincronizaci\u00f3n Animus {health} de {max}',
      'hud.feathersTitle': 'Plumas de \u00c1guila Dorada',
      'hud.movesCount': '{count}/{total} MOV.',
      'hud.flowScore': 'PUNTUACI\u00d3N FLOW',
      'hud.comboSub': 'SINC',
      'hud.fullscreenAria': 'Alternar pantalla completa',
      'hud.eagleAria': 'Activar Visi\u00f3n de \u00c1guila (E)',
      'hud.muteAria': 'Silenciar audio (M)',
      'hud.pauseAria': 'Abrir C\u00f3dice Animus y Pausa (P)',
      'hud.joystickAria': 'Joystick de movimiento',
      'hud.actionsAria': 'Controles de acci\u00f3n principales',
      'hud.movesAria': 'Movimientos de Parkour',
      'hud.moveKeyAria': '{name} (Tecla {key})',
      'hud.btnSync': 'SINC',
      'hud.btnSyncAria': 'Sincronizar Atalaya',
      'hud.btnVault': 'VAULT',
      'hud.btnVaultAria': 'Vault Inteligente',
      'hud.btnJump': 'SALTO',
      'hud.btnJumpAria': 'Saltar',

      'prompt.vaultReady': 'Vault Listo: [4] Kong \u00b7 [8] Thief \u00b7 [5] Reverse',
      'prompt.syncViewpoint': 'Pulsa [F] para Sincronizar \u00b7 Salto de Fe',
      'prompt.leapReady': 'Sincronizado \u00b7 L\u00e1nzate adelante para el Salto de Fe',

      'world.leapPrompt': 'SALTO DE FE  \u2192  [ESPACIO]',
      'world.syncPrompt': '[F] SINCRONIZAR ATALAYA',
      'world.vaultDefault': 'KONG / THIEF / REV',
      'world.vaultPreferred': '{move}  \u2022  SHIFT',

      'controls.run': 'Correr',
      'controls.jumpWallKick': 'Saltar y pared',
      'controls.jump': 'Saltar',
      'controls.parkourMoves': 'Movimientos Parkour',
      'controls.smartVault': 'Vault Inteligente',
      'controls.eagleVision': 'Visi\u00f3n de \u00c1guila',
      'controls.synchronize': 'Sincronizar',
      'controls.mute': 'Silenciar',
      'controls.restart': 'Reiniciar',

      'pause.heading': 'C\u00d3DICE DEL ANIMUS',
      'pause.sub': 'MEMORIA EN PAUSA \u00b7 {sequence}',
      'pause.switchLabel': 'Cambiar secuencia:',
      'pause.resumeBtn': 'REANUDAR MEMORIA',
      'pause.restartBtn': 'REINICIAR SECUENCIA',
      'pause.titleBtn': 'PANTALLA DE T\u00cdTULO',

      'victory.heading': 'SECUENCIA SINCRONIZADA',
      'victory.syncGrade': 'GRADO DE SINC',
      'victory.syncGradeAria': 'Grado de sincronizaci\u00f3n',
      'victory.flowScore': 'PUNTUACI\u00d3N FLOW',
      'victory.maxCombo': 'COMBO M\u00c1XIMO',
      'victory.feathers': 'PLUMAS',
      'victory.parkourMastery': 'DOMINIO PARKOUR',
      'victory.masteryGridKicker': 'CUADR\u00cdCULA DE DOMINIO DE LOS 8 MOVIMIENTOS',
      'victory.mastered': 'DOMINADO',
      'victory.unperformed': 'PENDIENTE',
      'victory.nextSeqBtn': 'SIGUIENTE SECUENCIA',
      'victory.replayBtn': 'REPETIR SECUENCIA',
      'victory.titleBtn': 'PANTALLA DE T\u00cdTULO',

      'rotate.dialogAria': 'Gira el dispositivo a horizontal',
      'rotate.kicker': 'VISOR PORT\u00c1TIL ANIMUS',
      'rotate.title': 'GIRA A HORIZONTAL',
      'rotate.desc': 'Gira tu dispositivo en horizontal para disfrutar de visi\u00f3n panor\u00e1mica del dosel y controles de parkour a dos pulgares.',
      'rotate.dismissBtn': 'JUGAR EN VERTICAL DE TODOS MODOS',

      'callout.levelDefaultTitle': 'SECUENCIA {num}',
      'callout.levelDefaultSub': 'Domina los 8 movimientos de parkour y alcanza la Atalaya del \u00c1guila',
      'callout.perfectVault': '{move} \u00b7 VAULT PERFECTO',
      'callout.relicTitle': 'PLUMA DEL ANIMUS RECOGIDA',
      'callout.relicSubCount': 'Reliquia {collected} / {total} \u00b7 +250 SINC',
      'callout.relicSubFallback': 'Pluma de \u00c1guila Dorada \u00b7 +250 SINC',
      'callout.checkpointTitle': 'PUNTO DE CONTROL DE MEMORIA',
      'callout.checkpointSub': 'Sincronizaci\u00f3n del Animus anclada',
      'callout.eagleOnTitle': 'VISI\u00d3N DE \u00c1GUILA ACTIVA',
      'callout.eagleOnSub': 'Vaults en oro \u00b7 Cornisas en cian \u00b7 Amenazas en carmes\u00ed',
      'callout.eagleOffTitle': 'VISI\u00d3N DE \u00c1GUILA DESACTIVADA',
      'callout.eagleOffSub': 'Volviendo al espectro del dosel',
      'callout.syncTitle': 'ATALAYA SINCRONIZADA',
      'callout.syncSub': '\u00a1Salta desde la percha del \u00e1guila hacia el heno de abajo!',
      'callout.leapTitle': 'SALTO DE FE',
      'callout.leapSub': 'Nada es verdad \u00b7 Todo est\u00e1 permitido',
      'callout.desyncTitle': 'DESINCRONIZADO',
      'callout.desyncSub': 'Restaurando el \u00faltimo anclaje de memoria...',
      'callout.completeTitle': 'SECUENCIA SINCRONIZADA',
      'callout.completeSubFallback': 'Memoria completada'
    }
  };

  /* --------------------------------------------------------------------------
   * 8 Universal Parkour Moves — Names stay internationally recognizable;
   * Creed titles and Codex descriptions are naturally localized in EN / CA / ES
   * -------------------------------------------------------------------------- */
  var _i18nMoves = {
    en: {
      backflip: {
        name: 'Backflip',
        shortName: 'Backflip',
        creedTitle: 'Shadow Ascent',
        description: 'Coiled vertical backward somersault with soaring upward boost for high ledges and evasive resets.'
      },
      frontflip: {
        name: 'Front Flip',
        shortName: 'Front Flip',
        creedTitle: 'Crimson Roll',
        description: 'Forward speed-preserving somersault that clears low jungle thorns and exits into a fluid assassin roll.'
      },
      sideflip: {
        name: 'Side Flip',
        shortName: 'Side Flip',
        creedTitle: 'Canopy Barrel',
        description: 'Nimble 2.5D lateral aerial barrel-tuck with a compact hitbox built for tight spike gaps and narrow perches.'
      },
      kong: {
        name: 'Kong Vault',
        shortName: 'Kong',
        creedTitle: 'Primate Surge',
        description: 'Explosive horizontal dive-and-push vault that drives both hands off barriers to catapult across wide chasms.'
      },
      reverse: {
        name: 'Reverse Vault',
        shortName: 'Reverse',
        creedTitle: 'Whirlwind Feint',
        description: '360-degree backward-spinning vault delivering immense upward pop and razor-sharp directional agility.'
      },
      gainer: {
        name: 'Gainer',
        shortName: 'Gainer',
        creedTitle: 'Moon-Kick Arc',
        description: 'Forward-traveling moon-kick backflip carving a soaring crescent arc across sunlit jungle chasms.'
      },
      cork: {
        name: 'Cork',
        shortName: 'Cork',
        creedTitle: 'Animus Helix',
        description: 'Master-tier off-axis twisting corkscrew with peak hangtime, twin Animus helix trails, and top combo score.'
      },
      thief: {
        name: 'Thief Vault',
        shortName: 'Thief',
        creedTitle: 'Phantom Stride',
        description: 'Sleek legs-first speed vault with a razor-low arc and effortless ground-flow preservation under low lintels.'
      }
    },

    ca: {
      backflip: {
        name: 'Backflip',
        shortName: 'Backflip',
        creedTitle: 'Ascens d\'Ombra',
        description: 'Mortal vertical enrere amb gran impuls ascendent per assolir cornises altes i reajustar la posici\u00f3.'
      },
      frontflip: {
        name: 'Front Flip',
        shortName: 'Front Flip',
        creedTitle: 'Tombarella Carmes\u00ed',
        description: 'Mortal endavant que conserva la velocitat, esquiva espines baixes i enlla\u00e7a amb una rodolada d\'assass\u00ed.'
      },
      sideflip: {
        name: 'Side Flip',
        shortName: 'Side Flip',
        creedTitle: 'Tonel del Dossel',
        description: 'Agilitat lateral a\u00e8ria amb perfil compacte, ideal per superar puntes estretes i lleixes ajustades.'
      },
      kong: {
        name: 'Kong Vault',
        shortName: 'Kong',
        creedTitle: 'Impuls Primat',
        description: 'Vault horitzontal explosiu recolzant ambdues mans sobre l\'obstacle per catapultar-se sobre abismes amples.'
      },
      reverse: {
        name: 'Reverse Vault',
        shortName: 'Reverse',
        creedTitle: 'Finta Remol\u00ed',
        description: 'Vault amb gir d\'esquena de 360 graus que ofereix una elevaci\u00f3 vertical immensa i m\u00e0xima agilitat.'
      },
      gainer: {
        name: 'Gainer',
        shortName: 'Gainer',
        creedTitle: 'Arc Lunar',
        description: 'Mortal enrere avan\u00e7ant amb puntada al cel que tra\u00e7a un arc creixent sobre els congostos assolellats.'
      },
      cork: {
        name: 'Cork',
        shortName: 'Cork',
        creedTitle: 'H\u00e8lix de l\'Animus',
        description: 'Tirabuix\u00f3 fora d\'eix de nivell mestre amb m\u00e0xima suspensi\u00f3, doble estela d\'ADN i la puntuaci\u00f3 m\u00e9s alta.'
      },
      thief: {
        name: 'Thief Vault',
        shortName: 'Thief',
        creedTitle: 'Pas Fantasma',
        description: 'Vault de velocitat amb les cames per davant, arc ras i conservaci\u00f3 impecable del ritme sota llindes baixes.'
      }
    },

    es: {
      backflip: {
        name: 'Backflip',
        shortName: 'Backflip',
        creedTitle: 'Ascenso de Sombra',
        description: 'Mortal vertical hacia atr\u00e1s con gran impulso ascendente para alcanzar cornisas altas y recolocarse.'
      },
      frontflip: {
        name: 'Front Flip',
        shortName: 'Front Flip',
        creedTitle: 'Voltereta Carmes\u00ed',
        description: 'Mortal hacia delante que conserva la velocidad, sortea espinas bajas y enlaza con una rodada fluida.'
      },
      sideflip: {
        name: 'Side Flip',
        shortName: 'Side Flip',
        creedTitle: 'Tonel del Dosel',
        description: '\u00c1gil giro lateral a\u00e9reo de perfil compacto, dise\u00f1ado para superar pinchos estrechos y salientes reducidos.'
      },
      kong: {
        name: 'Kong Vault',
        shortName: 'Kong',
        creedTitle: 'Impulso Primate',
        description: 'Vault horizontal explosivo impuls\u00e1ndose con ambas manos sobre barreras para catapultarse sobre abismos anchos.'
      },
      reverse: {
        name: 'Reverse Vault',
        shortName: 'Reverse',
        creedTitle: 'Finta Torbellino',
        description: 'Vault con giro de espalda de 360 grados que aporta una elevaci\u00f3n inmensa y agilidad direccional afilada.'
      },
      gainer: {
        name: 'Gainer',
        shortName: 'Gainer',
        creedTitle: 'Arco Lunar',
        description: 'Mortal hacia atr\u00e1s avanzando con patada al cielo que dibuja un arco elevado sobre desfiladeros soleados.'
      },
      cork: {
        name: 'Cork',
        shortName: 'Cork',
        creedTitle: 'H\u00e9lice del Animus',
        description: 'Sacacorchos fuera de eje de nivel maestro con m\u00e1xima suspensi\u00f3n, doble estela de ADN y la mayor puntuaci\u00f3n.'
      },
      thief: {
        name: 'Thief Vault',
        shortName: 'Thief',
        creedTitle: 'Paso Fantasma',
        description: 'Vault de velocidad con las piernas por delante, arco rasante y fluidez impecable bajo dinteles bajos.'
      }
    }
  };

  /* --------------------------------------------------------------------------
   * 3 Sequences — Names, Subtitles, Short Cards, Theme Tags & HUD Labels
   * -------------------------------------------------------------------------- */
  var _i18nLevels = {
    en: [
      {
        index: 0,
        roman: 'I',
        name: 'Sequence I: Dawn of the Canopy',
        shortTitle: 'I \u00b7 Dawn Canopy',
        themeTag: 'Dawn Canopy',
        subtitle: 'Sunlit Mayan Sanctuary \u2014 Master the Eight Creed Moves',
        hudLabel: 'SEQ I \u00b7 DAWN OF THE CANOPY'
      },
      {
        index: 1,
        roman: 'II',
        name: 'Sequence II: Emerald Aqueduct',
        shortTitle: 'II \u00b7 Emerald Aqueduct',
        themeTag: 'Emerald Aqueduct',
        subtitle: 'Cascading Arches \u2014 High-Road Shortcuts & Waterfall Chasms',
        hudLabel: 'SEQ II \u00b7 EMERALD AQUEDUCT'
      },
      {
        index: 2,
        roman: 'III',
        name: 'Sequence III: Crimson Eagle Sanctum',
        shortTitle: 'III \u00b7 Crimson Sanctum',
        themeTag: 'Crimson Sanctum',
        subtitle: 'Torchlit Citadel \u2014 Master Gauntlet & Grand Leap of Faith',
        hudLabel: 'SEQ III \u00b7 CRIMSON EAGLE SANCTUM'
      }
    ],

    ca: [
      {
        index: 0,
        roman: 'I',
        name: 'Seq\u00fc\u00e8ncia I: Alba del Dossel',
        shortTitle: 'I \u00b7 Alba del Dossel',
        themeTag: 'Alba del Dossel',
        subtitle: 'Santuari maia assolellat \u2014 Domina els vuit moviments del Credo',
        hudLabel: 'SEQ I \u00b7 ALBA DEL DOSSEL'
      },
      {
        index: 1,
        roman: 'II',
        name: 'Seq\u00fc\u00e8ncia II: Aq\u00fceducte Maragda',
        shortTitle: 'II \u00b7 Aq\u00fceducte Maragda',
        themeTag: 'Aq\u00fceducte Maragda',
        subtitle: 'Arcs amb cascades \u2014 Dreceres altes i abismes d\'aigua',
        hudLabel: 'SEQ II \u00b7 AQ\u00dcEDUCTE MARAGDA'
      },
      {
        index: 2,
        roman: 'III',
        name: 'Seq\u00fc\u00e8ncia III: Santuari de l\'\u00c0guila Carmes\u00ed',
        shortTitle: 'III \u00b7 Santuari Carmes\u00ed',
        themeTag: 'Santuari Carmes\u00ed',
        subtitle: 'Ciutadella amb torxes \u2014 Prova mestra i Gran Salt de Fe',
        hudLabel: 'SEQ III \u00b7 SANTUARI CARMES\u00cd'
      }
    ],

    es: [
      {
        index: 0,
        roman: 'I',
        name: 'Secuencia I: Alba del Dosel',
        shortTitle: 'I \u00b7 Alba del Dosel',
        themeTag: 'Alba del Dosel',
        subtitle: 'Santuario maya soleado \u2014 Domina los ocho movimientos del Credo',
        hudLabel: 'SEQ I \u00b7 ALBA DEL DOSEL'
      },
      {
        index: 1,
        roman: 'II',
        name: 'Secuencia II: Acueducto Esmeralda',
        shortTitle: 'II \u00b7 Acueducto Esmeralda',
        themeTag: 'Acueducto Esmeralda',
        subtitle: 'Arcos con cascadas \u2014 Atajos elevados y abismos de agua',
        hudLabel: 'SEQ II \u00b7 ACUEDUCTO ESMERALDA'
      },
      {
        index: 2,
        roman: 'III',
        name: 'Secuencia III: Santuario del \u00c1guila Carmes\u00ed',
        shortTitle: 'III \u00b7 Santuario Carmes\u00ed',
        themeTag: 'Santuario Carmes\u00ed',
        subtitle: 'Ciudadela con antorchas \u2014 Prueba maestra y Gran Salto de Fe',
        hudLabel: 'SEQ III \u00b7 SANTUARIO CARMES\u00cd'
      }
    ]
  };

  /* --------------------------------------------------------------------------
   * Diegetic World Cues (16 in-world canvas hints localized live)
   * -------------------------------------------------------------------------- */
  var _i18nCues = {
    ca: {
      'KONG VAULT \u2014 Dive over altar & launch chasm': 'KONG VAULT \u2014 Llan\u00e7a\'t sobre l\'altar i creua l\'abisme',
      'THIEF VAULT \u2014 Skim legs-first under lintel': 'THIEF VAULT \u2014 Llisca amb les cames sota la llinda',
      'FRONT FLIP \u2014 Flip cleanly past jungle thorns': 'FRONT FLIP \u2014 Supera netament les espines de la selva',
      'BACKFLIP \u2014 Coiled vertical leap to high ledge': 'BACKFLIP \u2014 Salt vertical enrere fins a la cornisa alta',
      'REVERSE VAULT \u2014 360\u00b0 high pop onto bridge': 'REVERSE VAULT \u2014 Impuls de 360\u00b0 cap al pont',
      'SIDE FLIP \u2014 Barrel-tuck over twin bronze spikes': 'SIDE FLIP \u2014 Gir lateral sobre les puntes de bronze',
      'GAINER \u2014 Moon-kick arc across sunlit gorge': 'GAINER \u2014 Arc lunar sobre el congost assolellat',
      'CORK \u2014 Twisting Animus leap onto Watchtower': 'CORK \u2014 Salt en h\u00e8lix cap a la torre de guaita',
      'REVERSE or BACKFLIP \u2014 Take the High Aqueduct': 'REVERSE o BACKFLIP \u2014 Puja a l\'Aq\u00fceducte Alt',
      'GAINER or KONG \u2014 Soar the Emerald Cascade': 'GAINER o KONG \u2014 Sobrevola la Cascada Maragda',
      'THIEF -> SIDE FLIP \u2014 Flow under the Viaduct': 'THIEF -> SIDE FLIP \u2014 Flueix sota el Viaducte',
      'CORK \u2014 Spiral up to the Sunken Belltower': 'CORK \u2014 Puja en espiral al Campanar Enfonsat',
      'THIEF -> SIDE FLIP \u2014 Flow the Sanctum Corridor': 'THIEF -> SIDE FLIP \u2014 Travessa el passad\u00eds del Santuari',
      'GAINER or CORK \u2014 Vault the Crimson Abyss': 'GAINER o CORK \u2014 Creua l\'Abisme Carmes\u00ed',
      'REVERSE VAULT \u2014 Ascend the High Gallery': 'REVERSE VAULT \u2014 Ascendeix a la Galeria Alta',
      'CORK \u2014 Reach the Grand Eagle Spire': 'CORK \u2014 Assolix la Gran Agulla de l\'\u00c0guila'
    },
    es: {
      'KONG VAULT \u2014 Dive over altar & launch chasm': 'KONG VAULT \u2014 Imp\u00falsate sobre el altar y cruza el abismo',
      'THIEF VAULT \u2014 Skim legs-first under lintel': 'THIEF VAULT \u2014 Desl\u00edzate con las piernas bajo el dintel',
      'FRONT FLIP \u2014 Flip cleanly past jungle thorns': 'FRONT FLIP \u2014 Supera con limpieza las espinas de la selva',
      'BACKFLIP \u2014 Coiled vertical leap to high ledge': 'BACKFLIP \u2014 Salto vertical atr\u00e1s hacia la cornisa alta',
      'REVERSE VAULT \u2014 360\u00b0 high pop onto bridge': 'REVERSE VAULT \u2014 Impulso de 360\u00b0 hacia el puente',
      'SIDE FLIP \u2014 Barrel-tuck over twin bronze spikes': 'SIDE FLIP \u2014 Giro lateral sobre los pinchos de bronce',
      'GAINER \u2014 Moon-kick arc across sunlit gorge': 'GAINER \u2014 Arco lunar sobre el desfiladero soleado',
      'CORK \u2014 Twisting Animus leap onto Watchtower': 'CORK \u2014 Salto en h\u00e9lice hacia la torre de vigilancia',
      'REVERSE or BACKFLIP \u2014 Take the High Aqueduct': 'REVERSE o BACKFLIP \u2014 Toma el Acueducto Alto',
      'GAINER or KONG \u2014 Soar the Emerald Cascade': 'GAINER o KONG \u2014 Sobrevuela la Cascada Esmeralda',
      'THIEF -> SIDE FLIP \u2014 Flow under the Viaduct': 'THIEF -> SIDE FLIP \u2014 Fluye bajo el Viaducto',
      'CORK \u2014 Spiral up to the Sunken Belltower': 'CORK \u2014 Sube en espiral al Campanario Hundido',
      'THIEF -> SIDE FLIP \u2014 Flow the Sanctum Corridor': 'THIEF -> SIDE FLIP \u2014 Recorre el corredor del Santuario',
      'GAINER or CORK \u2014 Vault the Crimson Abyss': 'GAINER o CORK \u2014 Salta el Abismo Carmes\u00ed',
      'REVERSE VAULT \u2014 Ascend the High Gallery': 'REVERSE VAULT \u2014 Asciende a la Galer\u00eda Alta',
      'CORK \u2014 Reach the Grand Eagle Spire': 'CORK \u2014 Alcanza la Gran Aguja del \u00c1guila'
    }
  };

  function _i18nNormalize(lang) {
    if (!lang) return null;
    var s = String(lang).trim().toLowerCase();
    if (s === 'ca' || s.indexOf('ca-') === 0 || s.indexOf('ca_') === 0) return 'ca';
    if (s === 'es' || s.indexOf('es-') === 0 || s.indexOf('es_') === 0) return 'es';
    if (s === 'en' || s.indexOf('en-') === 0 || s.indexOf('en_') === 0) return 'en';
    return null;
  }

  function _i18nReadStored() {
    try {
      if (typeof global.localStorage !== 'undefined' && global.localStorage) {
        return _i18nNormalize(global.localStorage.getItem(_i18nStorageKey));
      }
    } catch (_e) {}
    return null;
  }

  function _i18nWriteStored(lang) {
    try {
      if (typeof global.localStorage !== 'undefined' && global.localStorage) {
        global.localStorage.setItem(_i18nStorageKey, lang);
      }
    } catch (_e) {}
  }

  function _i18nDetectInitial() {
    var stored = _i18nReadStored();
    if (stored) return stored;
    try {
      if (typeof navigator !== 'undefined' && navigator) {
        var navLang = navigator.language || (Array.isArray(navigator.languages) && navigator.languages[0]) || '';
        var matched = _i18nNormalize(navLang);
        if (matched) return matched;
      }
    } catch (_e) {}
    return 'en';
  }

  var _i18nCurrentLang = _i18nDetectInitial();

  function _i18nSyncDocument() {
    try {
      if (typeof document !== 'undefined' && document) {
        if (document.documentElement) {
          document.documentElement.lang = _i18nCurrentLang;
        }
        var titleText = _i18nTranslate('app.pageTitle');
        if (titleText) {
          document.title = titleText;
        }
        var canvas = document.getElementById('game-canvas');
        if (canvas) {
          canvas.setAttribute('aria-label', _i18nTranslate('app.canvasLabel'));
        }
      }
    } catch (_e) {}
  }

  function _i18nTranslate(key, vars) {
    var dict = _i18nDict[_i18nCurrentLang] || _i18nDict.en;
    var val = Object.prototype.hasOwnProperty.call(dict, key)
      ? dict[key]
      : (Object.prototype.hasOwnProperty.call(_i18nDict.en, key) ? _i18nDict.en[key] : String(key));
    if (vars && typeof vars === 'object') {
      val = val.replace(/\{([a-zA-Z0-9_]+)\}/g, function (match, token) {
        return Object.prototype.hasOwnProperty.call(vars, token) && vars[token] != null
          ? String(vars[token])
          : match;
      });
    }
    return val;
  }

  function _i18nGetMoveText(moveId) {
    var langMap = _i18nMoves[_i18nCurrentLang] || _i18nMoves.en;
    var entry = langMap[moveId] || _i18nMoves.en[moveId];
    var base = (BC.MOVES && BC.MOVES[moveId]) || null;
    if (entry) {
      return {
        id: moveId,
        name: entry.name,
        shortName: entry.shortName,
        creedTitle: entry.creedTitle,
        description: entry.description
      };
    }
    return {
      id: moveId,
      name: (base && base.name) || String(moveId || ''),
      shortName: (base && base.name) || String(moveId || ''),
      creedTitle: (base && base.creedTitle) || '',
      description: (base && base.description) || ''
    };
  }

  function _i18nGetLevelText(levelIndex) {
    var idx = Math.max(0, levelIndex | 0);
    var list = _i18nLevels[_i18nCurrentLang] || _i18nLevels.en;
    var entry = list[idx] || _i18nLevels.en[idx];
    if (entry) return entry;
    var lv = (BC.LEVELS && BC.LEVELS[idx]) || null;
    var romans = ['I', 'II', 'III', 'IV', 'V'];
    var roman = romans[idx] || String(idx + 1);
    return {
      index: idx,
      roman: roman,
      name: (lv && lv.name) || _i18nTranslate('callout.levelDefaultTitle', { num: roman }),
      shortTitle: roman + ' \u00b7 ' + ((lv && lv.theme) || ''),
      themeTag: (lv && lv.theme) || '',
      subtitle: (lv && lv.subtitle) || '',
      hudLabel: 'SEQ ' + roman
    };
  }

  function _i18nGetCueText(rawText) {
    if (!rawText) return '';
    if (_i18nCurrentLang === 'en') return rawText;
    var map = _i18nCues[_i18nCurrentLang];
    if (map && Object.prototype.hasOwnProperty.call(map, rawText)) {
      return map[rawText];
    }
    return rawText;
  }

  function _i18nSetLang(lang) {
    var next = _i18nNormalize(lang);
    if (!next) return _i18nCurrentLang;
    var changed = next !== _i18nCurrentLang;
    _i18nCurrentLang = next;
    _i18nWriteStored(next);
    _i18nSyncDocument();
    if (changed) {
      for (var i = 0; i < _i18nListeners.length; i++) {
        try {
          _i18nListeners[i](next);
        } catch (_err) {}
      }
    }
    return _i18nCurrentLang;
  }

  function _i18nOnChange(fn) {
    if (typeof fn !== 'function') return function () {};
    if (_i18nListeners.indexOf(fn) === -1) {
      _i18nListeners.push(fn);
    }
    return function () {
      var idx = _i18nListeners.indexOf(fn);
      if (idx !== -1) _i18nListeners.splice(idx, 1);
    };
  }

  BC.I18N = {
    STORAGE_KEY: _i18nStorageKey,
    SUPPORTED: _i18nSupported,
    LANG_LABELS: _i18nLangLabels,
    LANG_NAMES: _i18nLangNames,
    getLang: function () {
      return _i18nCurrentLang;
    },
    setLang: _i18nSetLang,
    onChange: _i18nOnChange,
    t: _i18nTranslate,
    getMoveText: _i18nGetMoveText,
    getLevelText: _i18nGetLevelText,
    getCueText: _i18nGetCueText,
    syncDocument: _i18nSyncDocument
  };

  _i18nSyncDocument();
})(typeof window !== 'undefined' ? window : globalThis);
