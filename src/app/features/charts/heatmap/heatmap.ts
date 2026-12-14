import { Component } from '@angular/core';
import type { ChartOptions } from '@common/apexchart.model';
import { UIExamplesList } from '@component/ui-examples-list/ui-examples-list';
import { NgApexchartsModule } from 'ng-apexcharts';

function generateData(count: number, yrange: { min: number; max: number }) {
  var i = 0
  var series = []
  while (i < count) {
    var x = (i + 1).toString()
    var y =
      Math.floor(Math.random() * (yrange.max - yrange.min + 1)) + yrange.min

    series.push({
      x: x,
      y: y,
    })
    i++
  }
  return series
}

@Component({
  selector: 'app-heatmap',
  standalone: true,
  imports: [UIExamplesList,NgApexchartsModule],
  templateUrl: './heatmap.html',
  styles: ``
})

export class Heatmap {
  title="HeatMap Charts"
  basicheatmapChart: Partial<ChartOptions> = {
    chart: {
      height: 380,
      type: 'heatmap',
      toolbar: {
        show: false,
      },
    },
    dataLabels: {
      enabled: false,
    },
    colors: ['#53174D'],
    series: [
      {
        name: 'Metric 1',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 2',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 3',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 4',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 5',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric  6',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 7',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 8',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 9',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
    ],
    xaxis: {
      type: 'category',
    },
  }

  multipleheatmapChart: Partial<ChartOptions> = {
    chart: {
      height: 380,
      type: 'heatmap',
      toolbar: {
        show: false,
      },
    },
    dataLabels: {
      enabled: false,
    },
    colors: [
      '#53174D',
      '#6D3A67',
      '#9F85BD',
      '#9F85BD',
      '#53174D',
      '#F89C24',
      '#F89C24',
      '#9F85BD',
      '#9F85BD',
    ],
    series: [
      {
        name: 'Metric 1',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 2',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 3',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 4',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 5',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 6',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 7',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 8',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric 9',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
    ],
    xaxis: {
      type: 'category',
    },
  }

  colorheatmapChart: Partial<ChartOptions> = {
    chart: {
      height: 380,
      type: 'heatmap',
      toolbar: {
        show: false,
      },
    },
    plotOptions: {
      heatmap: {
        shadeIntensity: 0.5,

        colorScale: {
          ranges: [
            {
              from: -30,
              to: 5,
              name: 'Low',
              color: '#53174D',
            },
            {
              from: 6,
              to: 20,
              name: 'Medium',
              color: '#53174D',
            },
            {
              from: 21,
              to: 45,
              name: 'High',
              color: '#F89C24',
            },
            {
              from: 46,
              to: 55,
              name: 'Extreme',
              color: '#9F85BD',
            },
          ],
        },
      },
    },
    dataLabels: {
      enabled: false,
    },
    series: [
      {
        name: 'Jan',
        data: generateData(20, {
          min: -30,
          max: 55,
        }),
      },
      {
        name: 'Feb',
        data: generateData(20, {
          min: -30,
          max: 55,
        }),
      },
      {
        name: 'Mar',
        data: generateData(20, {
          min: -30,
          max: 55,
        }),
      },
      {
        name: 'Apr',
        data: generateData(20, {
          min: -30,
          max: 55,
        }),
      },
      {
        name: 'May',
        data: generateData(20, {
          min: -30,
          max: 55,
        }),
      },
      {
        name: 'Jun',
        data: generateData(20, {
          min: -30,
          max: 55,
        }),
      },
      {
        name: 'Jul',
        data: generateData(20, {
          min: -30,
          max: 55,
        }),
      },
      {
        name: 'Aug',
        data: generateData(20, {
          min: -30,
          max: 55,
        }),
      },
      {
        name: 'Sep',
        data: generateData(20, {
          min: -30,
          max: 55,
        }),
      },
    ],
  }

  roundedheatmapChart: Partial<ChartOptions> = {
    chart: {
      height: 380,
      type: 'heatmap',
      toolbar: {
        show: false,
      },
    },
    stroke: {
      width: 0,
    },
    plotOptions: {
      heatmap: {
        radius: 30,
        enableShades: false,
        colorScale: {
          ranges: [
            {
              from: 0,
              to: 50,
              color: '#53174D',
            },
            {
              from: 51,
              to: 100,
              color: '#9F85BD',
            },
          ],
        },
      },
    },
    colors: ['#53174D', '#9F85BD'],
    dataLabels: {
      enabled: true,
      style: {
        colors: ['#fff'],
      },
    },
    series: [
      {
        name: 'Metric1',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric2',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric3',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric4',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric5',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric6',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric7',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric8',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
      {
        name: 'Metric8',
        data: generateData(20, {
          min: 0,
          max: 90,
        }),
      },
    ],

    xaxis: {
      type: 'category',
    },
    grid: {
      borderColor: '#F5F3F8',
    },
  }
}
