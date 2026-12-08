package com.quranapp.tajweed

import android.content.Context
import android.graphics.Canvas
import android.graphics.Typeface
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

  init {
    setWillNotDraw(false)
  }

  private companion object {
    const val WIDE = 100_000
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
    // Colour: redraw the same, fully shaped word clipped to each coloured
    // letter's area. Colour spans would make Android shape the pieces apart
    // and misplace stacked marks.
    val top = -l.getLineBaseline(0) - o * 4
    val bottom = l.height + o * 4
    for (sp in spans) {
      val start = sp[0].coerceIn(0, text.length)
      val end = sp[1].coerceIn(start, text.length)
      if (end <= start) continue
      val x1 = l.getPrimaryHorizontal(start)
      val x2 = if (end >= text.length) l.getLineLeft(0) else l.getPrimaryHorizontal(end)
      canvas.save()
      canvas.clipRect(minOf(x1, x2), top, maxOf(x1, x2), bottom)
      paint.color = sp[2]
      l.draw(canvas)
      canvas.restore()
    }
    paint.color = baseColor
    canvas.restore()
  }

}
