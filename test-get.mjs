
fetch('http://localhost:3000/api/trades')
  .then(r => r.text())
  .then(data => {
    console.log('GET trades result:', data);
  });
