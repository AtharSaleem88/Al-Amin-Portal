import { Component } from '@angular/core';
import type { ChartOptions } from '@common/apexchart.model';
import { UIExamplesList } from '@component/ui-examples-list/ui-examples-list';
import { NgApexchartsModule } from 'ng-apexcharts';

@Component({
  selector: 'app-boxplot',
  standalone: true,
  imports: [UIExamplesList,NgApexchartsModule],
  templateUrl: './boxplot.html',
  styles: ``
})
export class Boxplot {
  title="Boxplot Charts"
  boxplotChart: Partial<ChartOptions> = {
    series: [
      {
        type: 'boxPlot',
        data: [
          {
            x: 'Jan 2015',
            y: [54, 66, 69, 75, 88],
          },
          {
            x: 'Jan 2016',
            y: [43, 65, 69, 76, 81],
          },
          {
            x: 'Jan 2017',
            y: [31, 39, 45, 51, 59],
          },
          {
            x: 'Jan 2018',
            y: [39, 46, 55, 65, 71],
          },
          {
            x: 'Jan 2019',
            y: [29, 31, 35, 39, 44],
          },
          {
            x: 'Jan 2020',
            y: [41, 49, 58, 61, 67],
          },
          {
            x: 'Jan 2021',
            y: [54, 59, 66, 71, 88],
          },
        ],
      },
    ],
    chart: {
      type: 'boxPlot',
      height: 350,
      toolbar: {
        show: false,
      },
    },
    plotOptions: {
      boxPlot: {
        colors: {
          upper: '#53174D',
          lower: '#9F85BD',
        },
      },
    },
    stroke: {
      colors: ['#B49FCB'],
    },
  }

  scatterChart: Partial<ChartOptions> = {
    series: [
      {
        name: 'Box',
        type: 'boxPlot',
        data: [
          {
            x: new Date('2017-01-01').getTime(),
            y: [54, 66, 69, 75, 88],
          },
          {
            x: new Date('2018-01-01').getTime(),
            y: [43, 65, 69, 76, 81],
          },
          {
            x: new Date('2019-01-01').getTime(),
            y: [31, 39, 45, 51, 59],
          },
          {
            x: new Date('2020-01-01').getTime(),
            y: [39, 46, 55, 65, 71],
          },
          {
            x: new Date('2021-01-01').getTime(),
            y: [29, 31, 35, 39, 44],
          },
        ],
      },
      {
        name: 'Outliers',
        type: 'scatter',
        data: [
          {
            x: new Date('2017-01-01').getTime(),
            y: 32,
          },
          {
            x: new Date('2018-01-01').getTime(),
            y: 25,
          },
          {
            x: new Date('2019-01-01').getTime(),
            y: 64,
          },
          {
            x: new Date('2020-01-01').getTime(),
            y: 27,
          },
          {
            x: new Date('2020-01-01').getTime(),
            y: 78,
          },
          {
            x: new Date('2021-01-01').getTime(),
            y: 15,
          },
        ],
      },
    ],
    chart: {
      type: 'boxPlot',
      height: 350,
      toolbar: {
        show: false,
      },
    },
    colors: ['#53174D', '#9F85BD'],
    stroke: {
      colors: ['#B49FCB'],
    },
    legend: {
      offsetY: 10,
    },
    xaxis: {
      type: 'datetime',
    },
    grid: {
      padding: {
        bottom: 5,
      },
    },
    tooltip: {
      shared: false,
      intersect: true,
    },
    plotOptions: {
      boxPlot: {
        colors: {
          upper: '#53174D',
          lower: '#9F85BD',
        },
      },
    },
  }
}
