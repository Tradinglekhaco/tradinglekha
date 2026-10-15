
fetch('http://localhost:3000/api/trades')
  .then(r => r.json())
  .then(data => {
    const trade = data[0];
    if(!trade) return console.log('No trades found');
    console.log('Testing update on trade:', trade.id);
    return fetch('http://localhost:3000/api/trades/' + trade.id, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ symbol: 'TEST_SYMBOL_ABC' })
    }).then(r => r.json()).then(res => console.log('Update result:', res));
  });
