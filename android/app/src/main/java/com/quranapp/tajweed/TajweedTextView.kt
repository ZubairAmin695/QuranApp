package com.quranapp.tajweed

import android.content.Context
import android.graphics.Canvas
import android.graphics.Typeface
import android.text.Layout
import android.text.SpannableString
import android.text.Spanned
import android.text.StaticLayout
import android.text.TextPaint
import android.text.style.ForegroundColorSpan
import android.view.View
import com.facebook.react.uimanager.PixelUtil
import com.facebook.react.views.text.ReactFontManager
import kotlin.math.ceil

/**
 * Draws one word of the mushaf with tajweed colours.
 *
 * React Native's nested <Text> gives every colour piece its own size/font
 * spans, so Android shapes each piece separately and Arabic letters lose
 * their joined and contextual forms. Here the whole word is one run whose
 * pieces differ only in colour, so it is shaped as a whole, as on iOS.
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
    val s = SpannableString(text)
    for (sp in spans) {
      val start = sp[0].coerceIn(0, text.length)
      val end = sp[1].coerceIn(start, text.length)
      if (end > start) s.setSpan(ForegroundColorSpan(sp[2]), start, end, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
    }
    // one word, never wrapped: lay it out on a very wide line, centre it in onDraw
    return StaticLayout.Builder.obtain(s, 0, s.length, paint, WIDE)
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
    val left = l.getLineLeft(0)
    val right = l.getLineRight(0)
    canvas.translate((width - (right - left)) / 2f - left, (baseline - l.getLineBaseline(0)).toFloat())
    l.draw(canvas)
    canvas.restore()
  }

}
