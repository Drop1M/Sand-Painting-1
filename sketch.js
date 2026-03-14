let handPose;
let video;
let hands = [];

//Sand grid parameters
let grid;
let w = 5; 
let cols, rows;
let hueValue = 200; 

let cameraIndex = 0; 

function preload() {
  handPose = ml5.handPose();
}

function setup() {
  // Create a full-screen canvas using windowWidth and windowHeight
  createCanvas(windowWidth, windowHeight);
  
  // Use floor to ensure that the number of rows and columns is an integer
  cols = floor(width / w);
  rows = floor(height / w);
  grid = make2DArray(cols, rows);
  colorMode(HSB, 360, 255, 255);

  navigator.mediaDevices.enumerateDevices()
    .then(function(devices) {
      let videoDevices = devices.filter(d => d.kind === 'videoinput');
      
      if (videoDevices.length > 0) {
        if (cameraIndex >= videoDevices.length) {
            cameraIndex = videoDevices.length - 1;
        }

        let selectedDeviceId = videoDevices[cameraIndex].deviceId;

        let constraints = {
          video: {
            deviceId: { exact: selectedDeviceId }
          },
          audio: false
        };

        video = createCapture(constraints, function() {
          handPose.detectStart(video, results => {
            hands = results;
            document.getElementById('loading').style.display = 'none';
          });
        });
        
        // Make the internal size of the video equal to the screen size so that the AI coordinates can correspond to the full screen.
        video.size(width, height);
        video.hide();
      } else {
        document.getElementById('loading').innerText = "No camera found!";
      }
    })
    .catch(function(err) {
      console.error("Failed to obtain the device list: " + err.message);
    });
}

function make2DArray(cols, rows) {
  let arr = new Array(cols);
  for (let i = 0; i < arr.length; i++) {
    arr[i] = new Array(rows).fill(0);
  }
  return arr;
}

function draw() {
  background(0);
  
  if (video) {
    push();
    translate(width, 0);
    scale(-1, 1);
    tint(255, 60); 
    image(video, 0, 0, width, height);
    pop();
  }

  if (hands.length > 0) {
    let hand = hands[0];
    
    let thumbX = width - hand.keypoints[4].x;
    let thumbY = hand.keypoints[4].y;
    
    let indexX = width - hand.keypoints[8].x;
    let indexY = hand.keypoints[8].y;

    let d = dist(thumbX, thumbY, indexX, indexY);

    noStroke();
    fill(255);
    circle(thumbX, thumbY, 10);
    circle(indexX, indexY, 10);

    if (d < 40) {
      let midX = (thumbX + indexX) / 2;
      let midY = (thumbY + indexY) / 2;

      let gridX = floor(midX / w);
      let gridY = floor(midY / w);

      let matrix = 5; 
      let extent = floor(matrix / 2);
      for (let i = -extent; i <= extent; i++) {
        for (let j = -extent; j <= extent; j++) {
          if (random(1) < 0.3) { 
            let col = gridX + i;
            let row = gridY + j;
            if (col >= 0 && col < cols && row >= 0 && row < rows) {
              if (grid[col][row] === 0) {
                grid[col][row] = hueValue; 
              }
            }
          }
        }
      }
      
      hueValue += 0.3; 
      if (hueValue > 360) hueValue = 0;
    }
  }

  for (let j = rows - 2; j >= 0; j--) {
    for (let i = 0; i < cols; i++) {
      if (grid[i][j] > 0) {
        let state = grid[i][j];
        let below = j + 1;
        let dir = random(1) < 0.5 ? -1 : 1; 

        if (grid[i][below] === 0) {
          grid[i][below] = state;
          grid[i][j] = 0;
        } else if (i + dir >= 0 && i + dir < cols && grid[i + dir][below] === 0) {
          grid[i + dir][below] = state;
          grid[i][j] = 0;
        } else if (i - dir >= 0 && i - dir < cols && grid[i - dir][below] === 0) {
          grid[i - dir][below] = state;
          grid[i][j] = 0;
        }
      }
    }
  }

  noStroke();
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      if (grid[i][j] > 0) {
        fill(grid[i][j], 200, 255);
        rect(i * w, j * w, w, w);
      }
    }
  }
}

// Add a function for adaptive window resizing
// When you press F11 to enter full screen or stretch the browser window, the canvas will automatically re铺满.
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  cols = floor(width / w);
  rows = floor(height / w);
  // Changing the window size will clear the current sand and regenerate the grid.
  grid = make2DArray(cols, rows); 
  if (video) {
    video.size(width, height);
  }
}