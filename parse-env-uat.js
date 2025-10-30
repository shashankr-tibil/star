const fs = require('fs');
const path = require('path');

// Location of the UAT environment file
const envFilePath = path.join(__dirname, 'src/environments/environment.uat.ts');

fs.readFile(envFilePath, 'utf8', (err, data) => {
  if (err) {
    console.error('❌ Error reading environment.uat.ts:', err);
    process.exit(1);
  }

  // Extract the object block between = and ;
  const match = data.match(/export\s+const\s+environment\s*=\s*{([\s\S]*?)};/);
  if (!match || !match[1]) {
    console.error('❌ Could not extract environment object');
    process.exit(1);
  }

  let objectBlock = match[1];

  // Create a safe parser
  const entries = objectBlock
    .split('\n')
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('//'))
    .map(line => line.replace(/,$/, '')) // remove trailing commas
    .map(line => {
      const [key, ...valueParts] = line.split(':');
      const keyName = key.trim().replace(/"/g, '').replace(/'/g, '');
      const rawValue = valueParts.join(':').trim();
      let cleanValue = rawValue.replace(/^['"`]/, '').replace(/['"`]$/, '');
      cleanValue = cleanValue.replace(/"/g, '\\"'); // escape double quotes
      return { key: keyName, value: cleanValue };
    });

  entries.forEach(({ key, value }) => {
    console.log(`${key}=${value}`);
  });
});
