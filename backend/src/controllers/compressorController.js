const { query } = require('../config/database');

exports.listCompressors = async (req, res) => {
  try {
    const { status, search } = req.query;
    let compressors = await query('SELECT * FROM compressors ORDER BY id ASC');
    const zones = await query('SELECT id, compressor_id, code, name, status FROM monitoring_zones');

    // Attach connected zones
    compressors = compressors.map(c => {
      const connectedZones = zones.filter(z => z.compressor_id === c.id);
      return {
        ...c,
        connected_zones_count: connectedZones.length,
        connected_zones: connectedZones
      };
    });

    if (status && status !== 'ALL') {
      compressors = compressors.filter(c => c.status.toUpperCase() === status.toUpperCase());
    }

    if (search) {
      const q = search.toLowerCase();
      compressors = compressors.filter(c =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q)
      );
    }

    return res.json({ success: true, count: compressors.length, data: compressors });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.getCompressorById = async (req, res) => {
  try {
    const { id } = req.params;
    const comps = await query('SELECT * FROM compressors WHERE id = ?', [id]);
    if (!comps || comps.length === 0) {
      return res.status(404).json({ success: false, message: 'Compressor not found' });
    }
    const compressor = comps[0];
    const zones = await query('SELECT * FROM monitoring_zones WHERE compressor_id = ?', [id]);
    compressor.connected_zones = zones;
    return res.json({ success: true, data: compressor });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.createCompressor = async (req, res) => {
  try {
    const {
      code,
      name,
      location,
      rated_capacity_cfm,
      operating_pressure_bar,
      power_rating_kw,
      specific_energy_sec,
      status
    } = req.body;

    if (!code || !name || !rated_capacity_cfm || !power_rating_kw) {
      return res.status(400).json({ success: false, message: 'Code, name, capacity, and power rating are required.' });
    }
    if (!Number.isFinite(Number(rated_capacity_cfm)) || Number(rated_capacity_cfm) <= 0 ||
        !Number.isFinite(Number(power_rating_kw)) || Number(power_rating_kw) <= 0) {
      return res.status(400).json({ success: false, message: 'Capacity and power rating must be positive numbers.' });
    }

    const result = await query(
      'INSERT INTO compressors (code, name, location, rated_capacity_cfm, operating_pressure_bar, power_rating_kw, specific_energy_sec, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [
        code.toUpperCase(),
        name,
        location || 'Main Compressor Room',
        Number(rated_capacity_cfm),
        Number(operating_pressure_bar || 7.0),
        Number(power_rating_kw),
        Number(specific_energy_sec || 0.12),
        status || 'RUNNING'
      ]
    );

    return res.status(201).json({
      success: true,
      message: 'Compressor created successfully.',
      data: { id: result.insertId, code, name }
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.updateCompressor = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      name,
      location,
      rated_capacity_cfm,
      operating_pressure_bar,
      power_rating_kw,
      specific_energy_sec,
      status
    } = req.body;

    const comps = await query('SELECT id FROM compressors WHERE id = ?', [id]);
    if (!comps || comps.length === 0) {
      return res.status(404).json({ success: false, message: 'Compressor not found.' });
    }
    if (!name || !location || !['RUNNING', 'STANDBY', 'MAINTENANCE', 'OFFLINE'].includes(status) ||
        ![rated_capacity_cfm, operating_pressure_bar, power_rating_kw, specific_energy_sec].every(value => Number.isFinite(Number(value)) && Number(value) > 0)) {
      return res.status(400).json({ success: false, message: 'Provide valid compressor details and status.' });
    }

    await query(
      'UPDATE compressors SET name = ?, location = ?, rated_capacity_cfm = ?, operating_pressure_bar = ?, power_rating_kw = ?, specific_energy_sec = ?, status = ? WHERE id = ?',
      [
        name,
        location,
        Number(rated_capacity_cfm),
        Number(operating_pressure_bar),
        Number(power_rating_kw),
        Number(specific_energy_sec),
        status,
        id
      ]
    );

    return res.json({ success: true, message: 'Compressor updated successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

exports.deleteCompressor = async (req, res) => {
  try {
    const { id } = req.params;
    const result = await query('DELETE FROM compressors WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ success: false, message: 'Compressor not found.' });
    }
    return res.json({ success: true, message: 'Compressor deleted successfully.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

