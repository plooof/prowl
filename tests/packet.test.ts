import { describe, expect, it } from 'vitest'
import { decodeBase45, encodeBase45 } from '../shared/base45.ts'
import { decodePacket, encodePackets } from '../shared/packet.ts'
import { makeReport, makeReports } from './fixtures.ts'

const bytes = (text: string) => new TextEncoder().encode(text)

describe('base45', () => {
  it('matches the examples in RFC 9285', () => {
    expect(encodeBase45(bytes('AB'))).toBe('BB8')
    expect(encodeBase45(bytes('Hello!!'))).toBe('%69 VD92EX0')
    expect(encodeBase45(bytes('base-45'))).toBe('UJCLQE7W581')
    expect(decodeBase45('QED8WEX0')).toEqual(bytes('ietf!'))
  })

  it('refuses text that no encoder makes', () => {
    for (const text of ['GGW', '::', 'A', 'ab0']) expect(() => decodeBase45(text)).toThrow()
  })
})

describe('packets', () => {
  it('brings reports back unchanged', () => {
    const reports = [
      makeReport(),
      makeReport({ id: 'ffffffffffffffff', team: '9999Z', matchLevel: 'playoff', station: 'red1' }),
      makeReport({ id: '1'.repeat(16), team: '1B', revision: 300, note: 'Läuft gut 🤖', tags: [] }),
      makeReport({ id: '2'.repeat(16), values: {}, note: '', matchLevel: 'practice' }),
    ]
    const packets = encodePackets(reports)
    expect(packets.flatMap((packet) => decodePacket(packet.text))).toEqual(reports)
  })

  it('still reads codes made by earlier versions of the app', () => {
    // If this fails, the format or Crescendo changed. Bump `format` or the game
    // revision instead of updating this text.
    const text =
      'PROWL:%A0G+1S118461S6HEC4IDFOA5ZDU50S42UWM%1R/50JI5GY67/L6H0100600400KB0000F72IDAOEDJOD+PCRPC6$CE440LE ZDAWEDZCVQE6%EKPC'
    expect(decodePacket(text)).toEqual([makeReport()])
  })

  it('splits a long day into codes that each stand alone', () => {
    const reports = makeReports(20)
    const packets = encodePackets(reports)
    expect(packets.length).toBeGreaterThan(1)
    for (const { text, reports: part } of packets) {
      expect(text).toMatch(/^[0-9A-Z $%*+\-./:]+$/)
      expect(text.length).toBeLessThanOrEqual(336)
      expect(decodePacket(text)).toEqual(part)
    }
    expect(packets.flatMap((packet) => packet.reports)).toEqual(reports)
  })

  it('fits the longest possible note in one code', () => {
    const report = makeReport({ note: '語'.repeat(200) })
    const packets = encodePackets([report])
    expect(packets).toHaveLength(1)
    expect(decodePacket(packets[0].text)).toEqual([report])
  })

  it('keeps scouts and events apart', () => {
    const packets = encodePackets([
      makeReport(),
      makeReport({ id: '3'.repeat(16), scout: 'Alex' }),
      makeReport({ id: '4'.repeat(16), event: '2024cmptx' }),
    ])
    expect(packets).toHaveLength(3)
  })

  it('refuses other codes and damaged ones', () => {
    const { text } = encodePackets([makeReport()])[0]
    expect(() => decodePacket('https://example.com')).toThrow('not a prowl code')
    expect(() => decodePacket(text.slice(0, -3))).toThrow()
    expect(() => decodePacket(text + '000')).toThrow()
    expect(() => decodePacket('PROWL:')).toThrow()
  })
})
