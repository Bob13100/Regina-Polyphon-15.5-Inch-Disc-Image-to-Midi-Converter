const upload = document.getElementById("imageUpload");
const image = document.getElementById("discImage");
const workspace = document.getElementById("workspace");
const centerDot = document.getElementById("centerDot");
const rotationHandle = document.getElementById("rotationHandle");
const startGuide = document.getElementById("startGuide");
const edgeGuide = document.getElementById("edgeGuide");
const canvas = document.getElementById("discCanvas");
const ctx = canvas.getContext("2d");
const scanDiscV = document.getElementById("scanDisc");
const sensitivity = document.getElementById("sensitivity");
const sensitivityValue = document.getElementById("sensitivityValue");
const scanMode = document.getElementById("scanMode");
const colorControls = document.getElementById("colorControls");
const backgroundMode = document.getElementById("backgroundMode");
const backgroundControls = document.getElementById("backgroundControls");

sensitivity.addEventListener("input", function () {
  sensitivityValue.textContent = sensitivity.value;
});

scanMode.addEventListener("change", function () {
  if (scanMode.value === "color") {
    colorControls.style.display = "block";
    backgroundControls.style.display = "none";
  } else {
    if (scanMode.value === "manual") {
      colorControls.style.display = "none";
      backgroundControls.style.display = "none";
    } else {
      colorControls.style.display = "none";
      backgroundControls.style.display = "block";
    }
  }
});

let draggingObject = null;
let rotating = false;

upload.addEventListener("change", function () {
  workspace.style.display = "inline-block";
  image.src = URL.createObjectURL(upload.files[0]);
});

image.addEventListener("dragstart", function (event) {
  event.preventDefault();
});

image.onload = function () {

  const displayWidth = 800;
  const aspectRatio = image.naturalHeight / image.naturalWidth;
  const displayHeight = Math.round(displayWidth * aspectRatio);
  workspace.style.width = displayWidth + "px";
  workspace.style.height = displayHeight + "px";

  image.style.width = displayWidth + "px";
  image.style.height = displayHeight + "px";

  canvas.width = displayWidth;
  canvas.height = displayHeight;

  canvas.style.width = displayWidth + "px";
  canvas.style.height = displayHeight + "px";

  const centerX = displayWidth / 2;
  const centerY = displayHeight / 2;

  centerDot.style.left = (centerX - centerDot.offsetWidth / 2) + "px";
  centerDot.style.top = (centerY - centerDot.offsetHeight / 2) + "px";

  startGuide.style.left = centerX + "px";
  startGuide.style.top = centerY + "px";
  startGuide.style.transform = "rotate(0rad)";

  edgeGuide.style.left = displayWidth + "px";
  edgeGuide.style.top = "0px";
  edgeGuide.style.height = displayHeight + "px";

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  ctx.drawImage(
    image,
    0,
    0,
    displayWidth,
    displayHeight
  );
};

function scanDiscF() {
  if (!image.src) return;

  const displayWidth = image.clientWidth;
const displayHeight = image.clientHeight;

canvas.width = displayWidth;
canvas.height = displayHeight;

ctx.clearRect(0, 0, canvas.width, canvas.height);

ctx.drawImage(
  image,
  0,
  0,
  displayWidth,
  displayHeight
);

  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const pixels = imageData.data;

  const foundBlobs = [];

  const tineRatios = [
  0.100684, 0.111574, 0.122413, 0.133161,
  0.144000, 0.154839, 0.165548, 0.176387,
  0.187097, 0.197806, 0.208645, 0.219355,
  0.230065, 0.240774, 0.251613, 0.262323,
  0.273032, 0.283742, 0.294452, 0.305161,
  0.316000, 0.326710, 0.337419, 0.348129,
  0.358839, 0.369548, 0.380258, 0.390968,
  0.401677, 0.412516, 0.423097, 0.433935,
  0.444645, 0.455355, 0.466065, 0.476774,
  0.487484, 0.498194, 0.508903, 0.519097,
  0.530323, 0.541032, 0.551742, 0.562452,
  0.573290, 0.583871, 0.594581, 0.605290,
  0.616000, 0.626710, 0.637419, 0.648258,
  0.658839, 0.669548, 0.680387, 0.691097,
  0.701806, 0.712516, 0.723226, 0.733935,
  0.744645, 0.755355, 0.766065, 0.776774,
  0.787484, 0.798194, 0.808903, 0.819613,
  0.830323, 0.841032, 0.851742, 0.862452,
  0.873161, 0.883871, 0.894581, 0.905290
];

  const workspaceRect = workspace.getBoundingClientRect();
  const centerRect = centerDot.getBoundingClientRect();
  const edgeRect = edgeGuide.getBoundingClientRect();

  const centerX = centerRect.left - workspaceRect.left + centerRect.width / 2;
  const centerY = centerRect.top - workspaceRect.top + centerRect.height / 2;

  const edgeX = edgeRect.left - workspaceRect.left + edgeRect.width / 2;
  const edgeY = edgeRect.top - workspaceRect.top + edgeRect.height / 2;

  const radius = Math.sqrt(
    (edgeX - centerX) ** 2 +
    (edgeY - centerY) ** 2
  );

  const threshold = Number(sensitivity.value);
  const minArea = 8;
  const maxArea = 10000000;

  const backgroundIsLight = backgroundMode.value === "light";

  const dark = new Uint8Array(canvas.width * canvas.height);

  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const dx = x - centerX;
      const dy = y - centerY;

      if (dx * dx + dy * dy > radius * radius) continue;

      const index = (y * canvas.width + x) * 4;
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const gray = (red + green + blue) / 3;

      if (backgroundIsLight) {
        if (gray > threshold) {
          dark[y * canvas.width + x] = 1;
        }
      } else {
        if (gray < threshold) {
          dark[y * canvas.width + x] = 1;
        }
      }
    }
  }

  const visited = new Uint8Array(canvas.width * canvas.height);
  const neighbors = [
    [1, 0], [-1, 0], [0, 1], [0, -1],
    [1, 1], [1, -1], [-1, 1], [-1, -1]
  ];

  function indexOf(x, y) {
    return y * canvas.width + x;
  }

  function inBounds(x, y) {
    return x >= 0 && x < canvas.width && y >= 0 && y < canvas.height;
  }

  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const startIndex = indexOf(x, y);

      if (!dark[startIndex] || visited[startIndex]) continue;

      const stack = [[x, y]];
      visited[startIndex] = 1;

      const pixelsInBlob = [];

      while (stack.length > 0) {
        const [cx, cy] = stack.pop();
        pixelsInBlob.push([cx, cy]);

        for (const [dx, dy] of neighbors) {
          const nx = cx + dx;
          const ny = cy + dy;

          if (!inBounds(nx, ny)) continue;

          const ni = indexOf(nx, ny);
          if (dark[ni] && !visited[ni]) {
            visited[ni] = 1;
            stack.push([nx, ny]);
          }
        }
      }

      const area = pixelsInBlob.length;
      if (area < minArea || area > maxArea) continue;

      let sumX = 0;
      let sumY = 0;

      for (const [px, py] of pixelsInBlob) {
        sumX += px;
        sumY += py;
      }

      const blobX = sumX / area;
      const blobY = sumY / area;

      let mu20 = 0;
      let mu02 = 0;
      let mu11 = 0;

      for (const [px, py] of pixelsInBlob) {
        const rx = px - blobX;
        const ry = py - blobY;

        mu20 += rx * rx;
        mu02 += ry * ry;
        mu11 += rx * ry;
      }

      const blobAngle = 0.5 * Math.atan2(2 * mu11, mu20 - mu02);
      const radialAngle = Math.atan2(blobY - centerY, blobX - centerX);

      let angleDiff = Math.abs(blobAngle - radialAngle);
      angleDiff = ((angleDiff + Math.PI) % Math.PI);
      if (angleDiff > Math.PI / 2) angleDiff = Math.PI - angleDiff;

      const isRadial = angleDiff < 0.6;

     if (isRadial) {
  const angle = (Math.atan2(blobY - centerY, blobX - centerX) + 2 * Math.PI) % (2 * Math.PI);
  const distance = Math.sqrt((blobX - centerX) ** 2 + (blobY - centerY) ** 2);

 const blobRatio = distance / radius;

if (blobRatio > 0.92) {
  continue;
}

let closestTine = 0;
let smallestDifference = Infinity;

for (let i = 0; i < tineRatios.length; i++) {
  const difference = Math.abs(blobRatio - tineRatios[i]);

  if (difference < smallestDifference) {
    smallestDifference = difference;
    closestTine = i + 1;
  }
}

       foundBlobs.push({
  x: blobX,
  y: blobY,
  area: area,
  angleDiff: angleDiff,
  angle: angle,
  distance: distance,
  ratio: blobRatio,
  tine: closestTine
});

  // Paint the detected blob red
  for (const [px, py] of pixelsInBlob) {
    const idx = (py * canvas.width + px) * 4;
    pixels[idx] = 255;     // red
    pixels[idx + 1] = 0;   // green
    pixels[idx + 2] = 0;   // blue
    pixels[idx + 3] = 255; // alpha
          }
        }
      }
    }

  foundBlobs.sort((a, b) => b.angle - a.angle);

  console.log("Detected blobs sorted by angle:", foundBlobs);

  console.log(
  "Blob distances:",
  foundBlobs.map(blob => blob.distance).sort((a, b) => a - b)
);

  ctx.putImageData(imageData, 0, 0);
  
}


scanDiscV.addEventListener("click", scanDiscF);

centerDot.addEventListener("mousedown", function (event) {
  event.preventDefault();
  draggingObject = centerDot;
});

rotationHandle.addEventListener("mousedown", function (event) {
  event.preventDefault();
  event.stopPropagation();
  rotating = true;
});

edgeGuide.addEventListener("mousedown", function (event) {
  event.preventDefault();
  draggingObject = edgeGuide;
});

startGuide.addEventListener("mousedown", function (event) {
  event.preventDefault();
  draggingObject = startGuide;
});

document.addEventListener("mousemove", function (event) {
  const rect = workspace.getBoundingClientRect();
  const mouseX = event.clientX - rect.left;
  const mouseY = event.clientY - rect.top;

  if (draggingObject === centerDot) {
    centerDot.style.left = (mouseX - centerDot.offsetWidth / 2) + "px";
    centerDot.style.top = (mouseY - centerDot.offsetHeight / 2) + "px";
  }

  if (draggingObject === edgeGuide) {
    edgeGuide.style.left = (mouseX - edgeGuide.offsetWidth / 2) + "px";
  }

  if (draggingObject === startGuide) {
    startGuide.style.left = mouseX + "px";
    startGuide.style.top = mouseY + "px";
  }

  if (rotating) {
    const centerStartX = rect.left + parseFloat(startGuide.style.left);
    const centerStartY = rect.top + parseFloat(startGuide.style.top);

    const dx = event.clientX - centerStartX;
    const dy = event.clientY - centerStartY;

    const angle = Math.atan2(dy, dx);
    startGuide.style.transform = `rotate(${angle}rad)`;
  }
});

document.addEventListener("mouseup", function () {
  draggingObject = null;
  rotating = false;
});
