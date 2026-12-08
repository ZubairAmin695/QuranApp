package com.quranapp.tajweed

import android.content.Context
import android.graphics.Canvas
import android.graphics.Typeface
import android.graphics.text.PositionedGlyphs
import android.graphics.text.TextRunShaper
import android.os.Build
import android.text.Layout
import android.text.StaticLayout
import android.text.TextPaint
import android.view.View
import com.facebook.react.uimanager.PixelUtil
import com.facebook.react.views.text.ReactFontManager
import kotlin.math.ceil

/**
 * Draws one word of the mushaf with tajweed colours.
 *
 * React Native's nested <Text> gives every colour piece its own size/font
 * spans, so Android shapes each piece separately and Arabic letters lose
 * their joined and contextual forms. Here the word is shaped once, as on
 * iOS, and each tajweed letter is painted over in its colour.
 *
 * The view sits exactly over a transparent RN <Text> of the same word, and
 * places the baseline the way RN's line-height span does.
 */
class TajweedTextView(context: Context) : View(context) {
  private val paint = TextPaint(TextPaint.ANTI_ALIAS_FLAG)
  private var text: String = ""
  private var spans: List<IntArray> = emptyList() // [start, end, color]
  private var fontSizeDp = 16f
  private var lineHeightDp = 0f
  private var overhangDp = 0f
  private var baseColor = 0xFF111111.toInt()
  private var fontFamily: String? = null
  private var layout: StaticLayout? = null
  private var glyphs: Glyphs? = null
  private var glyphsDone = false

  /** the whole word shaped once, with a colour for every glyph */
  private class Glyphs(val run: PositionedGlyphs, val colors: IntArray)

  init {
    setWillNotDraw(false)
  }

  private companion object {
    const val WIDE = 100_000
    const val NO_COLOR = 0 // fully transparent: never a real tajweed colour
  }

  fun setText(value: String?) { text = value ?: ""; invalidateLayout() }
  fun setSpans(value: List<IntArray>) { spans = value; invalidateLayout() }
  fun setFontSize(value: Float) { fontSizeDp = value; invalidateLayout() }
  fun setLineHeight(value: Float) { lineHeightDp = value; invalidate() }
  fun setOverhang(value: Float) { overhangDp = value; invalidate() }
  fun setBaseColor(value: Int) { baseColor = value; invalidateLayout() }
  fun setFontFamily(value: String?) { fontFamily = value; invalidateLayout() }

  private fun invalidateLayout() {
    layout = null
    glyphs = null
    glyphsDone = false
    invalidate()
  }

  private fun buildLayout(): StaticLayout {
    paint.textSize = PixelUtil.toPixelFromDIP(fontSizeDp)
    paint.color = baseColor
    paint.typeface =
        fontFamily?.let { ReactFontManager.getInstance().getTypeface(it, Typeface.NORMAL, context.assets) }
    // one word, never wrapped: lay it out on a very wide line, centre it in onDraw
    return StaticLayout.Builder.obtain(text, 0, text.length, paint, WIDE)
        .setAlignment(Layout.Alignment.ALIGN_NORMAL)
        .setIncludePad(false)
        .setMaxLines(1)
        .build()
  }

  /**
   * Android 12+: find which glyphs belong to which letter, so each glyph
   * (letter or haraka) gets exactly its own letter's colour.
   *
   * The word is shaped whole (the font joins letters with cursive
   * attachment, so pieces shaped apart would sit at the wrong height). Each
   * piece is also shaped on its own, with the word as context, only to learn
   * its glyph ids; lining those up with the whole word's glyphs tells which
   * glyph belongs to which piece. A ligature (one glyph for letters of
   * different pieces, like the name of Allah) matches nothing and is marked
   * NO_COLOR: it is coloured by position instead.
   *
   * Android's own layout draws the word in the plain colour first; these
   * glyphs are only painted over it.
   */
  private fun buildGlyphs(): Glyphs? {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return null
    // only the Arabic part: private-use mushaf marks (ayah circles, small
    // signs) at the end are laid out by Android as a separate run, and are
    // never coloured
    val n = text.indexOfFirst { it in '\uE000'..'\uF8FF' }.let { if (it < 0) text.length else it }
    if (n == 0) return null
    val full = TextRunShaper.shapeTextRun(text, 0, n, 0, n, 0f, 0f, true, paint)
    val fullIds = IntArray(full.glyphCount()) { full.getGlyphId(it) }
    // logical pieces: [start, end, color]
    val pieces = ArrayList<IntArray>()
    var at = 0
    for (sp in spans.sortedBy { it[0] }) {
      val s = sp[0].coerceIn(at, n)
      val e = sp[1].coerceIn(s, n)
      if (s > at) pieces.add(intArrayOf(at, s, baseColor))
      if (e > s) pieces.add(intArrayOf(s, e, sp[2]))
      at = e
    }
    if (at < n) pieces.add(intArrayOf(at, n, baseColor))
    val parts = pieces.map { p ->
      val g = TextRunShaper.shapeTextRun(text, p[0], p[1] - p[0], 0, n, 0f, 0f, true, paint)
      IntArray(g.glyphCount()) { g.getGlyphId(it) } to p[2]
    }
    // glyphs come out in visual order: right-to-left text puts the last piece
    // first; keep whichever order lines up best
    var best: IntArray? = null
    var bestHits = -1
    for (order in listOf(parts.asReversed(), parts)) {
      val ids = order.flatMap { it.first.asList() }.toIntArray()
      val cols = order.flatMap { (g, c) -> List(g.size) { c } }.toIntArray()
      val (colors, hits) = align(fullIds, ids, cols)
      if (hits > bestHits) { best = colors; bestHits = hits }
    }
    // too little in common: fall back to colouring by position
    if (best == null || bestHits * 2 < fullIds.size) return null
    return Glyphs(full, best)
  }

  /** longest-common-subsequence alignment; returns a colour per glyph of `a` */
  private fun align(a: IntArray, b: IntArray, bColors: IntArray): Pair<IntArray, Int> {
    val dp = Array(a.size + 1) { IntArray(b.size + 1) }
    for (i in a.indices.reversed()) for (j in b.indices.reversed()) {
      dp[i][j] = if (a[i] == b[j]) dp[i + 1][j + 1] + 1 else maxOf(dp[i + 1][j], dp[i][j + 1])
    }
    val colors = IntArray(a.size) { NO_COLOR }
    var i = 0
    var j = 0
    while (i < a.size && j < b.size) {
      when {
        a[i] == b[j] -> { colors[i] = bColors[j]; i++; j++ }
        dp[i + 1][j] >= dp[i][j + 1] -> i++
        else -> j++
      }
    }
    return colors to dp[0][0]
  }

  override fun onDraw(canvas: Canvas) {
    super.onDraw(canvas)
    if (text.isEmpty()) return
    val l = layout ?: buildLayout().also { layout = it }
    val fm = paint.fontMetricsInt
    // same as RN's CustomLineHeightSpan: half the leading goes above the ascent
    val baseline =
        if (lineHeightDp > 0) {
          val lh = ceil(PixelUtil.toPixelFromDIP(lineHeightDp)).toInt()
          val leading = lh - (-fm.ascent + fm.descent)
          -fm.ascent + ceil(leading / 2.0f).toInt()
        } else {
          -fm.ascent
        }
    canvas.save()
    // An Arabic word starts at its right edge; align that edge with the view.
    // (Centring would push words with trailing waqf marks to the right, as
    // Android counts the marks in the line width but RN's text box does not.)
    // The view extends `overhang` past the word's box on every side, so marks
    // above, below and after the word are not clipped.
    val o = PixelUtil.toPixelFromDIP(overhangDp)
    canvas.translate(width - o - l.getLineRight(0), o + baseline - l.getLineBaseline(0))
    paint.color = baseColor
    l.draw(canvas)
    if (!glyphsDone) { glyphs = buildGlyphs(); glyphsDone = true }
    val gl = glyphs
    if (gl != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      // the Arabic run starts at the right edge of its first letter
      val x = l.getPrimaryHorizontal(0) - gl.run.advance
      drawGlyphs(canvas, l, gl, x, l.getLineBaseline(0).toFloat(), o)
      canvas.restore()
      return
    }
    // Before Android 12: redraw the same, fully shaped word clipped to each
    // coloured letter's area. Colour spans would make Android shape the
    // pieces apart and misplace stacked marks.
    val top = -l.getLineBaseline(0) - o * 4
    val bottom = l.height + o * 4
    for (sp in spans) {
      val (x1, x2) = spanX(l, sp) ?: continue
      canvas.save()
      canvas.clipRect(x1, top, x2, bottom)
      paint.color = sp[2]
      l.draw(canvas)
      canvas.restore()
    }
    paint.color = baseColor
    canvas.restore()
  }

  @androidx.annotation.RequiresApi(Build.VERSION_CODES.S)
  private fun drawGlyphs(canvas: Canvas, l: StaticLayout, gl: Glyphs, x: Float, y: Float, o: Float) {
    val run = gl.run
    val id = IntArray(1)
    val pos = FloatArray(2)
    for (i in 0 until run.glyphCount()) {
      val c = gl.colors[i]
      if (c == baseColor) continue
      id[0] = run.getGlyphId(i)
      pos[0] = x + run.getGlyphX(i)
      pos[1] = y + run.getGlyphY(i)
      if (c != NO_COLOR) {
        paint.color = c
        canvas.drawGlyphs(id, 0, pos, 0, 1, run.getFont(i), paint)
        continue
      }
      // a ligature: repaint the parts that lie over coloured letters
      for (sp in spans) {
        val (x1, x2) = spanX(l, sp) ?: continue
        canvas.save()
        canvas.clipRect(x1, -y - o * 4, x2, l.height + o * 4)
        paint.color = sp[2]
        canvas.drawGlyphs(id, 0, pos, 0, 1, run.getFont(i), paint)
        canvas.restore()
      }
    }
    paint.color = baseColor
  }

  /** horizontal extent of a coloured span in the layout, left to right */
  private fun spanX(l: StaticLayout, sp: IntArray): Pair<Float, Float>? {
    val start = sp[0].coerceIn(0, text.length)
    val end = sp[1].coerceIn(start, text.length)
    if (end <= start) return null
    val x1 = l.getPrimaryHorizontal(start)
    val x2 = if (end >= text.length) l.getLineLeft(0) else l.getPrimaryHorizontal(end)
    return minOf(x1, x2) to maxOf(x1, x2)
  }
}
