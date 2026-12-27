// Makes MP3 files with the encoder that is part of Windows. MP3, because VS Code can't open newer kinds like Opus.
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const BLOCK = 1152; // samples in one piece of MP3

function wav([left, right]) {
  const data = Buffer.alloc(44 + left.length * 4);
  data.write('RIFF'); data.writeUInt32LE(36 + left.length * 4, 4); data.write('WAVEfmt ', 8); data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20); data.writeUInt16LE(2, 22); data.writeUInt32LE(48000, 24); data.writeUInt32LE(192000, 28);
  data.writeUInt16LE(4, 32); data.writeUInt16LE(16, 34); data.write('data', 36); data.writeUInt32LE(left.length * 4, 40);
  const whole = (v) => Math.round(Math.max(-1, Math.min(1, v)) * 32767);
  for (let i = 0; i < left.length; i++) { data.writeInt16LE(whole(left[i]), 44 + i * 4); data.writeInt16LE(whole(right[i]), 46 + i * 4); }
  return data;
}

// MP3 always starts with a bit of silence. This first piece without sound tells players how much to leave out
// at the start and at the end, in the way the LAME program does it: browsers only look for that name.
function info(first, pieces, bytes, start, end) {
  const piece = Buffer.alloc(first.length);
  first.copy(piece, 0, 0, 4);
  piece[1] |= 1; // no checksum
  let at = 36;
  piece.write('Info', at); piece.writeUInt32BE(15, at + 4); piece.writeUInt32BE(pieces, at + 8); piece.writeUInt32BE(bytes + first.length, at + 12);
  for (let i = 0; i < 100; i++) piece[at + 16 + i] = Math.floor((i * 256) / 100); // where each percent of the song is
  at += 120;
  piece.write('LAME3.100', at); piece[at + 9] = 1; // the same number of bits all the time
  piece.writeUIntBE((start << 12) | end, at + 21, 3);
  return piece;
}

function makeMp3(sound, bitrate) {
  const place = fs.mkdtempSync(path.join(os.tmpdir(), 'prepare-songs-')), from = path.join(place, 'song.wav'), to = path.join(place, 'song.mp3');
  try {
    fs.writeFileSync(from, wav(sound));
    execFileSync('powershell', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(__dirname, 'mp3.ps1'), '-In', from, '-Out', to, '-Rate', String(bitrate)]);
    let file = fs.readFileSync(to);
    // Windows writes a note in front of the sound with the length of the silence. Take it from there, and leave the note out
    const start = parseInt(file.toString('latin1', 0, 4096).replace(/\0/g, '').match(/iTunSMPB \w{8} (\w{8})/)[1], 16);
    file = file.subarray(10 + ((file[6] << 21) | (file[7] << 14) | (file[8] << 7) | file[9]));
    const size = (144 * bitrate) / 48000;
    if (file[0] !== 255 || file[size] !== 255 || file.length % size) throw new Error('Windows made an MP3 file that looks different than expected');
    const pieces = file.length / size, end = pieces * BLOCK - start - sound[0].length;
    return Buffer.concat([info(file.subarray(0, size), pieces, file.length, start, end), file]);
  } finally { fs.rmSync(place, { recursive: true, force: true }); }
}

module.exports = { makeMp3 };
