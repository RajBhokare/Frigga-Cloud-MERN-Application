require('dotenv').config();

const connectDB = require('./src/config/db');
const Incident = require('./src/models/Incident');
const User = require('./src/models/User');
const mongoose = require('mongoose');

const hoursAgo = (hours) => new Date(Date.now() - hours * 60 * 60 * 1000);

const incidents = [
  {
    title: 'Elevated authentication latency in EU region',
    serviceName: 'Auth API',
    severity: 'High',
    status: 'Investigating',
    description: 'Login requests in the EU region are experiencing elevated latency and intermittent timeouts.',
    rootCauseNote: 'Investigating increased database connection wait times.',
    createdHoursAgo: 2
  },
  {
    title: 'Payment authorization failures',
    serviceName: 'Payment Gateway',
    severity: 'Critical',
    status: 'Open',
    description: 'A subset of card authorization requests is failing after the latest gateway configuration change.',
    rootCauseNote: '',
    createdHoursAgo: 1
  },
  {
    title: 'Intermittent cache misses on product catalog',
    serviceName: 'Catalog API',
    severity: 'Medium',
    status: 'Investigating',
    description: 'Catalog reads are intermittently bypassing the regional cache and increasing origin traffic.',
    rootCauseNote: 'Comparing cache key behavior across regions.',
    createdHoursAgo: 8
  },
  {
    title: 'Edge CDN stale asset responses',
    serviceName: 'Edge CDN',
    severity: 'Low',
    status: 'Open',
    description: 'Some users may receive stale static assets while edge cache invalidation completes.',
    rootCauseNote: '',
    createdHoursAgo: 5
  },
  {
    title: 'Queue processing backlog cleared',
    serviceName: 'Worker Queue',
    severity: 'High',
    status: 'Resolved',
    description: 'Background jobs accumulated after a worker pool disruption and delayed notification delivery.',
    rootCauseNote: 'Worker pool capacity was restored and queued jobs drained.',
    createdHoursAgo: 30,
    resolvedHoursAgo: 26
  },
  {
    title: 'Elevated object storage error rate',
    serviceName: 'Object Storage',
    severity: 'Critical',
    status: 'Resolved',
    description: 'Uploads and downloads briefly returned elevated 5xx responses in one availability zone.',
    rootCauseNote: 'Failover completed after an availability-zone networking issue.',
    createdHoursAgo: 72,
    resolvedHoursAgo: 69
  }
];

const seed = async () => {
  await connectDB();
  let user = await User.findOne({ email: 'demo@pulsewatch.dev' });
  if (!user) {
    user = await User.create({
      name: 'PulseWatch Demo',
      email: 'demo@pulsewatch.dev',
      password: 'Demo@1234'
    });
  }

  for (const item of incidents) {
    const exists = await Incident.exists({
      title: item.title,
      serviceName: item.serviceName,
      createdBy: user._id
    });
    if (exists) continue;

    await Incident.create({
      title: item.title,
      serviceName: item.serviceName,
      severity: item.severity,
      status: item.status,
      description: item.description,
      rootCauseNote: item.rootCauseNote,
      createdBy: user._id,
      createdAt: hoursAgo(item.createdHoursAgo),
      ...(item.resolvedHoursAgo
        ? { resolvedAt: hoursAgo(item.resolvedHoursAgo) }
        : {})
    });
  }

  console.log('Seeded the PulseWatch demo user and incidents.');
};

seed()
  .catch((error) => {
    console.error(`Unable to seed PulseWatch data: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
