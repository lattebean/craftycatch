import Phaser from '../lib/phaser.js';
import { SCENE_KEYS } from '../common/scene-keys.js';
import { ASSET_KEYS } from '../common/assets.js';

const FALLING_OBJECT_FRAMES = [
  'button1.png',
  'button2.png',
  'button3.png',
  'button4.png',
  'button5.png',
  'thread1.png',
  'thread2.png',
  'thread3.png',
  'needle_pin1.png',
  'needle_pin2.png',
  'needle_pin3.png',
  'needle_pin4.png',
  'needle_pin5.png',
];

export class GameScene extends Phaser.Scene {
  constructor() {
    super({
      key: SCENE_KEYS.GAME_SCENE,
    });

    this.playerOne = undefined;
    this.playerTwo = undefined;
    this.playerOneLabel = undefined;
    this.playerTwoLabel = undefined;
    this.cursors = undefined;
    this.playerOneKeys = undefined;
    this.playerOneScore = 0;
    this.playerTwoScore = 0;
    this.playerOneScoreText = undefined;
    this.playerTwoScoreText = undefined;
    this.playerTwoLabelText = undefined;
    this.timerText = undefined;
    this.modeText = undefined;
    this.timeLeft = 30;
    this.isGameOver = false;
    this.gameStarted = false;
    this.gameMode = 'single';
    this.spawnTimer = undefined;
    this.menuContainer = undefined;
  }

  init() {
    this.playerOneScore = 0;
    this.playerTwoScore = 0;
    this.timeLeft = 30;
    this.isGameOver = false;
    this.gameStarted = false;
    this.gameMode = 'single';
  }

  /**
   * @public
   * Tied to the Phaser Scene lifecycle. Will run one time after the PRELOAD
   * logic is finished. Runs each time the Phaser Scene restarts.
   * @returns {void}
   */
  create() {
    // get scene width and height
    const { width, height } = this.scale;

    this.fallingObjects = [];

    // add game background
    this.add.image(width / 2, height / 2, ASSET_KEYS.BACKGROUND);
    // add players
    this.playerOne = this.add.image(width * 0.3, height - 100, ASSET_KEYS.JAR).setDepth(1).setTint(0x66ccff);
    this.playerTwo = this.add.image(width * 0.7, height - 100, ASSET_KEYS.JAR).setDepth(1).setTint(0xff8aa8);

    this.playerOneLabel = this.add.text(this.playerOne.x, height - 180, 'P1', {
      fontSize: '24px',
      color: '#66ccff',
    }).setOrigin(0.5);
    this.playerTwoLabel = this.add.text(this.playerTwo.x, height - 180, 'P2', {
      fontSize: '24px',
      color: '#ff8aa8',
    }).setOrigin(0.5);

    this.add.text(16, 16, 'P1:', {
      fontSize: '32px',
      color: '#ffffff',
    });
    this.playerOneScoreText = this.add.text(80, 16, '0', {
      fontSize: '32px',
      color: '#ffffff',
    });
    this.playerTwoLabelText = this.add.text(width - 260, 16, 'P2:', {
      fontSize: '32px',
      color: '#ffffff',
    });
    this.playerTwoScoreText = this.add.text(width - 195, 16, '0', {
      fontSize: '32px',
      color: '#ffffff',
    });
    this.modeText = this.add.text(width / 2, 16, 'Choose a mode to start', {
      fontSize: '24px',
      color: '#ffffff',
    }).setOrigin(0.5, 0);
    this.timerText = this.add.text(width / 2, 48, 'Time: 30', {
      fontSize: '28px',
      color: '#ffffff',
    }).setOrigin(0.5, 0);

    this.cursors = this.input.keyboard.createCursorKeys();
    this.playerOneKeys = this.input.keyboard.addKeys({
      left: Phaser.Input.Keyboard.KeyCodes.A,
      right: Phaser.Input.Keyboard.KeyCodes.D,
    });

    this.spawnTimer = this.time.addEvent({
      delay: 500,
      loop: true,
      paused: true,
      callback: this.spawnFallingObject,
      callbackScope: this,
    });

    this.showMenu();
  }

  update(time, delta) {
    if (this.isGameOver || !this.gameStarted) {
      return;
    }

    const { width, height } = this.scale;
    const distance = 200 * (delta / 1000);
    const playerSpeed = 500 * (delta / 1000);
    this.timeLeft -= delta / 1000;
    this.timerText.setText(`Time: ${Math.max(0, Math.ceil(this.timeLeft))}`);

    if (this.timeLeft <= 0) {
      if (this.gameMode === 'single') {
        this.endGame(`Time Up! Score: ${this.playerOneScore}`);
        return;
      }

      if (this.playerOneScore > this.playerTwoScore) {
        this.endGame('Player 1 Wins!');
      } else if (this.playerTwoScore > this.playerOneScore) {
        this.endGame('Player 2 Wins!');
      } else {
        this.endGame('Tie Game!');
      }

      return;
    }

    const playerOneBounds = this.playerOne.getBounds();
    const playerTwoBounds = this.playerTwo.getBounds();

    if (this.playerOneKeys.left.isDown) {
      this.playerOne.x -= playerSpeed;
    } else if (this.playerOneKeys.right.isDown) {
      this.playerOne.x += playerSpeed;
    }

    if (this.cursors.left.isDown) {
      this.playerTwo.x -= playerSpeed;
    } else if (this.cursors.right.isDown) {
      this.playerTwo.x += playerSpeed;
    }

    const halfPlayerWidth = this.playerOne.displayWidth / 2;
    this.playerOne.x = Phaser.Math.Clamp(this.playerOne.x, halfPlayerWidth, width - halfPlayerWidth);

    if (this.gameMode === 'multi') {
      this.playerTwo.x = Phaser.Math.Clamp(this.playerTwo.x, halfPlayerWidth, width - halfPlayerWidth);
    }

    this.playerOneLabel.x = this.playerOne.x;
    this.playerTwoLabel.x = this.playerTwo.x;

    for (let index = this.fallingObjects.length - 1; index >= 0; index -= 1) {
      const fallingObject = this.fallingObjects[index];

      fallingObject.y += distance;

      const touchesPlayerOne = Phaser.Geom.Intersects.RectangleToRectangle(playerOneBounds, fallingObject.getBounds());
      const touchesPlayerTwo = this.gameMode === 'multi'
        && Phaser.Geom.Intersects.RectangleToRectangle(playerTwoBounds, fallingObject.getBounds());

      if (touchesPlayerOne && touchesPlayerTwo) {
        this.playerOneScore += 5;
        this.playerTwoScore += 5;
        this.playerOneScoreText.setText(`${this.playerOneScore}`);
        this.playerTwoScoreText.setText(`${this.playerTwoScore}`);
        fallingObject.destroy();
        this.fallingObjects.splice(index, 1);

        if (this.playerOneScore >= 500) {
          this.endGame('Player 1 Wins!');
        } else if (this.playerTwoScore >= 500) {
          this.endGame('Player 2 Wins!');
        }

        continue;
      }

      if (touchesPlayerOne) {
        this.playerOneScore += 10;
        this.playerOneScoreText.setText(`${this.playerOneScore}`);
        fallingObject.destroy();
        this.fallingObjects.splice(index, 1);

        if (this.playerOneScore >= 500) {
          this.endGame(this.gameMode === 'single' ? 'You Win!' : 'Player 1 Wins!');
        }

        continue;
      }

      if (touchesPlayerTwo) {
        this.playerTwoScore += 10;
        this.playerTwoScoreText.setText(`${this.playerTwoScore}`);
        fallingObject.destroy();
        this.fallingObjects.splice(index, 1);

        if (this.playerTwoScore >= 500) {
          this.endGame('Player 2 Wins!');
        }

        continue;
      }

      if (fallingObject.y > height + 50) {
        fallingObject.destroy();
        this.fallingObjects.splice(index, 1);
      }
    }
  }

  spawnFallingObject() {
    const { width } = this.scale;
    const randomFrame = Phaser.Utils.Array.GetRandom(FALLING_OBJECT_FRAMES);
    const fallingObject = this.add.image(
      Phaser.Math.Between(80, width - 80),
      -50,
      ASSET_KEYS.OBJECTS,
      randomFrame,
    ).setDepth(0);

    fallingObject.setScale(0.75);
    this.fallingObjects.push(fallingObject);
  }

  showMenu() {
    const { width, height } = this.scale;
    const titleText = this.add.text(width / 2, height / 2 - 120, 'Jar Catch', {
      fontSize: '56px',
      color: '#ffffff',
    }).setOrigin(0.5);

    const singlePlayerButton = this.add.text(width / 2, height / 2 - 10, 'Single Player', {
      fontSize: '36px',
      color: '#66ccff',
      backgroundColor: '#1b2a41',
      padding: { left: 16, right: 16, top: 10, bottom: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const multiplayerButton = this.add.text(width / 2, height / 2 + 70, 'Multiplayer', {
      fontSize: '36px',
      color: '#ff8aa8',
      backgroundColor: '#412136',
      padding: { left: 16, right: 16, top: 10, bottom: 10 },
    }).setOrigin(0.5).setInteractive({ useHandCursor: true });

    const helpText = this.add.text(width / 2, height / 2 + 150, 'P1 uses A / D. P2 uses Left / Right.', {
      fontSize: '24px',
      color: '#ffffff',
    }).setOrigin(0.5);

    singlePlayerButton.on('pointerdown', () => {
      this.startGame('single');
    });

    multiplayerButton.on('pointerdown', () => {
      this.startGame('multi');
    });

    this.menuContainer = [titleText, singlePlayerButton, multiplayerButton, helpText];
  }

  startGame(mode) {
    this.gameMode = mode;
    this.gameStarted = true;
    this.spawnTimer.paused = false;
    this.modeText.setText(mode === 'single' ? 'Single Player - Reach 500 before time runs out' : 'Multiplayer - First to 500 wins');

    for (const item of this.menuContainer) {
      item.destroy();
    }

    if (mode === 'single') {
      this.playerTwo.setVisible(false);
      this.playerTwoLabel.setVisible(false);
      this.playerTwoLabelText.setVisible(false);
      this.playerTwoScoreText.setVisible(false);
    }
  }

  endGame(message) {
    const { width, height } = this.scale;

    this.isGameOver = true;
    this.spawnTimer.remove();

    this.add.text(width / 2, height / 2, message, {
      fontSize: '48px',
      color: '#ffffff',
    }).setOrigin(0.5);

    this.input.once('pointerdown', () => {
      this.scene.restart();
    });
  }
}
